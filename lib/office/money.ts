// The money engine: pure functions over plain rows. No I/O.
import type {
  Adjustment, Class, Enrolment, EnrolmentTermFee, Expense, HourPack, Lesson,
  LessonStudent, Payment, Pricing, Staff, Student, Term, TutorRate,
} from "./types";
import { adelaideDate } from "./time";

export interface MoneyInput {
  today: string;
  gstRegistered: boolean;
  students: Pick<Student, "id" | "family_id">[];
  classes: Pick<Class, "id" | "tutor_id">[];
  enrolments: Enrolment[];
  terms: Term[];
  termFees: EnrolmentTermFee[];
  lessons: Pick<Lesson, "id" | "class_id" | "tutor_id" | "starts_at" | "duration_minutes" | "status" | "pay_tutor" | "is_trial">[];
  lessonStudents: Pick<LessonStudent, "lesson_id" | "student_id" | "charge">[];
  hourPacks: HourPack[];
  payments: Payment[];
  adjustments: Adjustment[];
  rates: TutorRate[];
  staff: Pick<Staff, "id" | "on_costs_pct">[];
}

export interface LessonStudentValue {
  lessonId: string;
  studentId: string;
  enrolmentId: string | null;
  pricing: Pricing | null;
  valueCents: number;
  hoursUsed: number;
  charged: boolean;
}

type LessonRow = MoneyInput["lessons"][number];

const EPS = 1e-9;
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function byStartThenId(a: LessonRow, b: LessonRow) {
  return cmp(a.starts_at, b.starts_at) || cmp(a.id, b.id);
}

// adelaideDate is slow (time-zone maths) and the same lesson times recur across calls, so memoise it.
// Pure, so sharing across requests is safe; the cap keeps memory bounded.
const dayMemo = new Map<string, string>();
function dayOf(iso: string): string {
  let d = dayMemo.get(iso);
  if (d === undefined) {
    if (dayMemo.size >= 200_000) dayMemo.clear();
    d = adelaideDate(iso);
    dayMemo.set(iso, d);
  }
  return d;
}

/** Enrolments grouped by `student|class`, each group newest start first (then id), as enrolmentFor picks. */
function enrolmentIndex(enrolments: Enrolment[]): Map<string, Enrolment[]> {
  const idx = new Map<string, Enrolment[]>();
  for (const e of enrolments) {
    const k = `${e.student_id}|${e.class_id}`;
    const g = idx.get(k);
    if (g) g.push(e);
    else idx.set(k, [e]);
  }
  for (const g of idx.values()) g.sort((a, b) => cmp(b.starts_on, a.starts_on) || cmp(a.id, b.id));
  return idx;
}

function enrolmentFor(idx: Map<string, Enrolment[]>, studentId: string, classId: string | null, date: string): Enrolment | null {
  if (!classId) return null;
  for (const e of idx.get(`${studentId}|${classId}`) ?? []) {
    if (e.starts_on <= date && (e.ends_on === null || date <= e.ends_on)) return e;
  }
  return null;
}

function termContains(t: Term, date: string) {
  return (t.starts_on === null || t.starts_on <= date) && (t.ends_on === null || date <= t.ends_on);
}

/** Terms that overlap an enrolment's date span. Terms with no start date are skipped. */
function overlappingTerms(input: MoneyInput, e: Enrolment): Term[] {
  return input.terms
    .filter((t) => t.starts_on !== null)
    .filter((t) => (e.ends_on === null || t.starts_on! <= e.ends_on) && (t.ends_on === null || t.ends_on >= e.starts_on))
    .sort((a, b) => cmp(a.starts_on!, b.starts_on!) || cmp(a.id, b.id));
}

/** termFees override ?? enrolment.term_fee_cents ?? 0 */
function termFee(input: MoneyInput, e: Enrolment, t: Term, overrides?: Map<string, number>): number {
  const o = overrides
    ? overrides.get(`${e.id}|${t.id}`)
    : input.termFees.find((f) => f.enrolment_id === e.id && f.term_id === t.id)?.fee_cents;
  return o !== undefined ? o : (e.term_fee_cents ?? 0);
}

function termFeeIndex(input: MoneyInput): Map<string, number> {
  // First match wins, as with find().
  const m = new Map<string, number>();
  for (const f of input.termFees) {
    const k = `${f.enrolment_id}|${f.term_id}`;
    if (!m.has(k)) m.set(k, f.fee_cents);
  }
  return m;
}

function splitEvenly(total: number, n: number): number[] {
  const base = Math.floor(total / n);
  const rem = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

// lessonStudentValues is a pure function of these arrays. Pages call familyLedger once per family
// on the same input, so cache the result per input object, checked against the array identities
// (inputs are treated as immutable; replacing an array recomputes).
type Cached = { refs: unknown[]; values: LessonStudentValue[] };
const valuesCache = new WeakMap<MoneyInput, Cached>();
const cacheRefs = (i: MoneyInput) => [i.lessons, i.lessonStudents, i.enrolments, i.terms, i.termFees, i.hourPacks];

export function lessonStudentValues(input: MoneyInput): LessonStudentValue[] {
  const refs = cacheRefs(input);
  const hit = valuesCache.get(input);
  if (hit && hit.refs.every((r, i) => r === refs[i])) return hit.values.map((v) => ({ ...v }));
  const values = computeLessonStudentValues(input);
  valuesCache.set(input, { refs, values });
  return values.map((v) => ({ ...v }));
}

function computeLessonStudentValues(input: MoneyInput): LessonStudentValue[] {
  const lessonById = new Map(input.lessons.map((l) => [l.id, l]));
  const enrolIdx = enrolmentIndex(input.enrolments);
  const overrides = termFeeIndex(input);
  const enrolmentById = new Map<string, Enrolment>();
  for (const e of input.enrolments) if (!enrolmentById.has(e.id)) enrolmentById.set(e.id, e);
  const termById = new Map<string, Term>();
  for (const t of input.terms) if (!termById.has(t.id)) termById.set(t.id, t);
  const termsFor = new Map<string, Term[]>();
  const overlapping = (e: Enrolment) => {
    let t = termsFor.get(e.id);
    if (!t) termsFor.set(e.id, (t = overlappingTerms(input, e)));
    return t;
  };
  type Row = { lesson: LessonRow; date: string; studentId: string; charge: boolean | null; enrolment: Enrolment | null };
  const rows: Row[] = [];
  for (const r of input.lessonStudents) {
    const lesson = lessonById.get(r.lesson_id);
    if (!lesson) continue;
    const date = dayOf(lesson.starts_at);
    rows.push({
      lesson,
      date,
      studentId: r.student_id,
      charge: r.charge,
      enrolment: enrolmentFor(enrolIdx, r.student_id, lesson.class_id, date),
    });
  }
  rows.sort((a, b) => byStartThenId(a.lesson, b.lesson) || cmp(a.studentId, b.studentId));

  const values = new Map<Row, number>();
  const hours = new Map<Row, number>();

  // per_lesson
  for (const r of rows) {
    if (r.charge === true && r.enrolment?.pricing === "per_lesson") values.set(r, r.enrolment.rate_cents ?? 0);
  }

  // per_term: spread each term fee over the enrolment's lessons in that term (charge !== false)
  const termGroups = new Map<string, Row[]>();
  for (const r of rows) {
    if (r.charge === false || r.enrolment?.pricing !== "per_term") continue;
    const date = r.date;
    const term = overlapping(r.enrolment).find((t) => termContains(t, date));
    if (!term) {
      if (r.charge === true) values.set(r, 0);
      continue;
    }
    const key = `${r.enrolment.id}|${term.id}`;
    const g = termGroups.get(key);
    if (g) g.push(r);
    else termGroups.set(key, [r]);
  }
  for (const [key, group] of termGroups) {
    const [enrolmentId, termId] = key.split("|");
    const e = enrolmentById.get(enrolmentId)!;
    const t = termById.get(termId)!;
    const parts = splitEvenly(termFee(input, e, t, overrides), group.length);
    group.forEach((r, i) => {
      if (r.charge === true) values.set(r, parts[i]);
    });
  }

  // hour_pack: FIFO per student
  const byStudent = new Map<string, Row[]>();
  for (const r of rows) {
    if (r.charge !== true || r.enrolment?.pricing !== "hour_pack") continue;
    const g = byStudent.get(r.studentId);
    if (g) g.push(r);
    else byStudent.set(r.studentId, [r]);
  }
  const packsByStudent = new Map<string, HourPack[]>();
  for (const p of input.hourPacks) {
    if (!byStudent.has(p.student_id)) continue;
    const g = packsByStudent.get(p.student_id);
    if (g) g.push(p);
    else packsByStudent.set(p.student_id, [p]);
  }
  for (const [studentId, group] of byStudent) {
    const packs = (packsByStudent.get(studentId) ?? []).sort((a, b) => cmp(a.sold_on, b.sold_on) || cmp(a.id, b.id));
    const remaining = packs.map((p) => p.hours);
    const newest = packs[packs.length - 1];
    for (const r of group) {
      const used = r.lesson.duration_minutes / 60;
      hours.set(r, used);
      let need = used;
      let cents = 0;
      for (let i = 0; i < packs.length && need > EPS; i++) {
        if (remaining[i] <= EPS || packs[i].hours <= 0) continue;
        const take = Math.min(need, remaining[i]);
        cents += (packs[i].price_cents / packs[i].hours) * take;
        remaining[i] -= take;
        need -= take;
      }
      if (need > EPS && newest && newest.hours > 0) cents += (newest.price_cents / newest.hours) * need;
      values.set(r, Math.round(cents));
    }
  }

  return rows
    .filter((r) => r.charge === true)
    .map((r) => ({
      lessonId: r.lesson.id,
      studentId: r.studentId,
      enrolmentId: r.enrolment?.id ?? null,
      pricing: r.enrolment?.pricing ?? null,
      valueCents: values.get(r) ?? 0,
      hoursUsed: hours.get(r) ?? 0,
      charged: true,
    }));
}

export function hoursLeft(input: MoneyInput): Map<string, number> {
  const left = new Map<string, number>();
  for (const s of input.students) left.set(s.id, 0);
  for (const p of input.hourPacks) left.set(p.student_id, (left.get(p.student_id) ?? 0) + p.hours);
  for (const v of lessonStudentValues(input)) {
    if (v.pricing === "hour_pack") left.set(v.studentId, (left.get(v.studentId) ?? 0) - v.hoursUsed);
  }
  // Round to 2dp (matches hours numeric(6,2)); `|| 0` avoids -0.
  for (const [k, v] of left) left.set(k, Math.round(v * 100) / 100 || 0);
  return left;
}

export interface LedgerEntry {
  date: string;
  kind: "lesson" | "term_fee" | "hour_pack" | "adjustment" | "payment";
  amountCents: number;
  label: string;
  refId: string;
  /** Set on adjustment entries only. */
  adjustmentKind?: Adjustment["kind"];
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = { bank_transfer: "Bank transfer", cash: "Cash", card: "Card", other: "Other" };
export const ADJUSTMENT_KIND_LABEL: Record<Adjustment["kind"], string> = { opening_balance: "Opening balance", charge: "Charge", credit: "Credit" };

function adjustmentLabel(a: Adjustment): string {
  if (a.kind === "opening_balance") return a.note ? `Opening balance: ${a.note}` : "Opening balance";
  return a.note ?? ADJUSTMENT_KIND_LABEL[a.kind] ?? a.kind;
}

export function familyLedger(
  input: MoneyInput,
  familyId: string,
): { entries: LedgerEntry[]; chargedCents: number; paidCents: number; owingCents: number } {
  const studentIds = new Set(input.students.filter((s) => s.family_id === familyId).map((s) => s.id));
  const lessonById = new Map(input.lessons.map((l) => [l.id, l]));
  const entries: LedgerEntry[] = [];

  for (const v of lessonStudentValues(input)) {
    if (!studentIds.has(v.studentId) || v.pricing !== "per_lesson") continue;
    const l = lessonById.get(v.lessonId)!;
    const date = dayOf(l.starts_at);
    entries.push({ date, kind: "lesson", amountCents: v.valueCents, label: `Lesson ${date}`, refId: `${v.lessonId}:${v.studentId}` });
  }

  for (const e of input.enrolments) {
    if (!studentIds.has(e.student_id) || e.pricing !== "per_term") continue;
    for (const t of overlappingTerms(input, e)) {
      const date = t.starts_on! > e.starts_on ? t.starts_on! : e.starts_on;
      if (date > input.today) continue;
      const fee = termFee(input, e, t);
      if (fee === 0) continue;
      entries.push({ date, kind: "term_fee", amountCents: fee, label: `${t.name} fee`, refId: `${e.id}:${t.id}` });
    }
  }

  for (const p of input.hourPacks) {
    // Carry-over packs are already covered by the opening balance.
    if (!studentIds.has(p.student_id) || p.is_carry_over) continue;
    entries.push({ date: p.sold_on, kind: "hour_pack", amountCents: p.price_cents, label: `${p.hours}h pack`, refId: p.id });
  }

  for (const a of input.adjustments) {
    if (a.family_id !== familyId) continue;
    entries.push({ date: a.on_date, kind: "adjustment", amountCents: a.amount_cents, label: adjustmentLabel(a), refId: a.id, adjustmentKind: a.kind });
  }

  for (const p of input.payments) {
    if (p.family_id !== familyId) continue;
    entries.push({ date: p.received_on, kind: "payment", amountCents: p.amount_cents, label: `Payment (${PAYMENT_METHOD_LABEL[p.method] ?? p.method})`, refId: p.id });
  }

  entries.sort((a, b) => cmp(a.date, b.date) || cmp(a.kind, b.kind) || cmp(a.refId, b.refId));
  const chargedCents = entries.filter((e) => e.kind !== "payment").reduce((a, e) => a + e.amountCents, 0);
  const paidCents = entries.filter((e) => e.kind === "payment").reduce((a, e) => a + e.amountCents, 0);
  return { entries, chargedCents, paidCents, owingCents: chargedCents - paidCents };
}

function lessonPay(input: MoneyInput, l: LessonRow): number {
  if (l.pay_tutor !== true) return 0;
  const date = dayOf(l.starts_at);
  let best: TutorRate | null = null;
  for (const r of input.rates) {
    if (r.tutor_id !== l.tutor_id || r.effective_from > date) continue;
    if (!best || r.effective_from > best.effective_from) best = r;
  }
  if (!best) return 0;
  return Math.round((l.duration_minutes / 60) * best.hourly_cents);
}

export function tutorPay(
  input: MoneyInput,
  tutorId: string,
  from: string,
  to: string,
): { lessons: { lessonId: string; startsAt: string; hours: number; payCents: number }[]; hours: number; payCents: number } {
  const lessons = input.lessons
    .filter((l) => l.tutor_id === tutorId && l.pay_tutor === true)
    .filter((l) => {
      const d = dayOf(l.starts_at);
      return d >= from && d <= to;
    })
    .sort(byStartThenId)
    .map((l) => ({ lessonId: l.id, startsAt: l.starts_at, hours: l.duration_minutes / 60, payCents: lessonPay(input, l) }));
  return {
    lessons,
    hours: lessons.reduce((a, l) => a + l.hours, 0),
    payCents: lessons.reduce((a, l) => a + l.payCents, 0),
  };
}

export type WorthKey = "class" | "student" | "tutor" | "month";
export interface WorthRow { key: string; valueCents: number; tutorCostCents: number; worthCents: number }

export function gstPart(cents: number, registered: boolean): number {
  return registered ? Math.round(cents / 11) : 0;
}

export function worth(input: MoneyInput, groupBy: WorthKey, from: string, to: string): WorthRow[] {
  const inRange = (l: LessonRow) => {
    const d = dayOf(l.starts_at);
    return d >= from && d <= to;
  };
  const keyOf = (l: LessonRow): string => {
    switch (groupBy) {
      case "class": return l.class_id ?? "one-off";
      case "tutor": return l.tutor_id;
      case "month": return dayOf(l.starts_at).slice(0, 7);
      default: return "";
    }
  };
  const acc = new Map<string, { value: number; cost: number }>();
  const add = (key: string, value: number, cost: number) => {
    const a = acc.get(key) ?? { value: 0, cost: 0 };
    a.value += value;
    a.cost += cost;
    acc.set(key, a);
  };
  const lessonById = new Map(input.lessons.map((l) => [l.id, l]));
  const onCosts = new Map(input.staff.map((s) => [s.id, s.on_costs_pct]));

  const charged = new Map<string, string[]>(); // lessonId -> charged student ids
  for (const v of lessonStudentValues(input)) {
    const l = lessonById.get(v.lessonId)!;
    if (!inRange(l)) continue;
    const net = v.valueCents - gstPart(v.valueCents, input.gstRegistered);
    add(groupBy === "student" ? v.studentId : keyOf(l), net, 0);
    const g = charged.get(l.id);
    if (g) g.push(v.studentId);
    else charged.set(l.id, [v.studentId]);
  }

  for (const l of input.lessons) {
    if (l.pay_tutor !== true || !inRange(l)) continue;
    const cost = Math.round((lessonPay(input, l) * (100 + (onCosts.get(l.tutor_id) ?? 0))) / 100);
    if (groupBy !== "student") {
      add(keyOf(l), 0, cost);
      continue;
    }
    const ids = (charged.get(l.id) ?? []).sort(cmp);
    if (ids.length === 0) {
      add("unassigned", 0, cost);
      continue;
    }
    const base = Math.floor(cost / ids.length);
    const rem = cost - base * ids.length;
    ids.forEach((id, i) => add(id, 0, base + (i === 0 ? rem : 0)));
  }

  return [...acc.entries()]
    .sort(([a], [b]) => cmp(a, b))
    .map(([key, a]) => ({ key, valueCents: a.value, tutorCostCents: a.cost, worthCents: a.value - a.cost }));
}

export function cashByMonth(
  payments: Payment[],
  expenses: Expense[],
  from: string,
  to: string,
): { month: string; inCents: number; outCents: number; netCents: number }[] {
  const acc = new Map<string, { inC: number; outC: number }>();
  const bump = (date: string, inC: number, outC: number) => {
    if (date < from || date > to) return;
    const m = date.slice(0, 7);
    const a = acc.get(m) ?? { inC: 0, outC: 0 };
    a.inC += inC;
    a.outC += outC;
    acc.set(m, a);
  };
  for (const p of payments) bump(p.received_on, p.amount_cents, 0);
  for (const e of expenses) bump(e.spent_on, 0, e.amount_cents);
  return [...acc.entries()]
    .sort(([a], [b]) => cmp(a, b))
    .map(([month, a]) => ({ month, inCents: a.inC, outCents: a.outC, netCents: a.inC - a.outC }));
}
