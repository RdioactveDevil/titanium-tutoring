import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, localDateTimeToIso } from "../time";
import type { ClassKind, Lesson, Mode } from "../types";

export type OneOffLessonInput = {
  tutorId: string;
  /** ISO UTC instant */
  startsAt: string;
  durationMinutes: number;
  mode: Mode;
  location?: string;
  gradefarmLink?: string;
  studentIds: string[];
  isTrial: boolean;
};

/**
 * Inserts a one-off lesson (no class, no scheduled_for) and its students; returns the lesson id.
 * There is no transaction across the two inserts, so if the students insert fails the lesson is deleted and the error thrown.
 */
export async function insertOneOffLesson(supabase: SupabaseClient, input: OneOffLessonInput): Promise<string> {
  const { data: lesson, error } = await supabase
    .from("lessons")
    .insert({
      class_id: null,
      scheduled_for: null,
      tutor_id: input.tutorId,
      starts_at: input.startsAt,
      duration_minutes: input.durationMinutes,
      mode: input.mode,
      location: input.location?.trim() || null,
      gradefarm_link: input.gradefarmLink?.trim() || null,
      is_trial: input.isTrial,
      status: "scheduled",
    })
    .select("id")
    .single();
  if (error || !lesson) throw error ?? new Error("Could not create the lesson");

  const ids = [...new Set(input.studentIds)];
  if (ids.length) {
    const { error: sErr } = await supabase.from("lesson_students").insert(ids.map((student_id) => ({ lesson_id: lesson.id, student_id })));
    if (sErr) {
      await supabase.from("lessons").delete().eq("id", lesson.id);
      throw sErr;
    }
  }
  return lesson.id as string;
}

export type UpcomingLesson = Lesson & { student_count: number };

/** Next lessons of a class from now, by starts_at, excluding cancelled ones. */
export async function listUpcomingLessons(supabase: SupabaseClient, classId: string, limit = 8): Promise<UpcomingLesson[]> {
  const { data, error } = await supabase
    .from("lessons")
    .select("*, lesson_students(student_id)")
    .eq("class_id", classId)
    .eq("status", "scheduled")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as (Lesson & { lesson_students: { student_id: string }[] })[]).map(({ lesson_students, ...l }) => ({
    ...l,
    student_count: lesson_students?.length ?? 0,
  }));
}

/** Lesson columns a tutor may see. pay_tutor and flags_overridden are deliberately absent. */
const SAFE_COLUMNS =
  "id, class_id, tutor_id, scheduled_for, starts_at, duration_minutes, mode, location, gradefarm_link, is_trial, status, cancelled_by, notice_at, recorded_by, recorded_at, created_at";

export type CalendarLesson = Omit<Lesson, "pay_tutor" | "flags_overridden"> & {
  class_name: string | null;
  class_kind: ClassKind | null;
};

export type ListLessonsOpts = {
  /** Adelaide dates, inclusive. */
  from: string;
  to: string;
  tutorId?: string;
  studentId?: string;
  mode?: Mode;
  viewer: { id: string; role: "admin" | "tutor" };
};

/**
 * Lessons between two Adelaide dates (inclusive), by start time.
 * The tutor and student filters apply to admins only. A tutor always gets just their own lessons
 * (RLS already enforces it; the tutor_id filter is defence in depth).
 */
export async function listLessons(supabase: SupabaseClient, opts: ListLessonsOpts): Promise<CalendarLesson[]> {
  const isAdmin = opts.viewer.role === "admin";
  const useStudent = isAdmin && !!opts.studentId;
  let q = supabase
    .from("lessons")
    .select(`${SAFE_COLUMNS}, classes(name, kind)${useStudent ? ", lesson_students!inner(student_id)" : ""}`)
    .gte("starts_at", localDateTimeToIso(`${opts.from}T00:00`))
    .lt("starts_at", localDateTimeToIso(`${addDays(opts.to, 1)}T00:00`))
    .order("starts_at");
  if (!isAdmin) q = q.eq("tutor_id", opts.viewer.id);
  else if (opts.tutorId) q = q.eq("tutor_id", opts.tutorId);
  if (useStudent) q = q.eq("lesson_students.student_id", opts.studentId!);
  if (opts.mode) q = q.eq("mode", opts.mode);
  const { data, error } = await q;
  if (error) throw error;
  type Row = Omit<CalendarLesson, "class_name" | "class_kind"> & { classes: { name: string; kind: ClassKind | null } | null };
  return ((data ?? []) as unknown as Row[]).map(({ classes, ...l }) => ({
    ...l,
    class_name: classes?.name ?? null,
    class_kind: classes?.kind ?? null,
  }));
}

export type RosterRow = {
  lesson_id: string;
  student_id: string;
  first_name: string;
  last_name: string | null;
  year_level: string | null;
  subjects: string | null;
  parent_phone: string | null;
  attendance: "present" | "absent" | null;
  /** When an absent student gave notice (not money). */
  notice_at: string | null;
};

/** Student names for lessons via the security-definer roster RPC (no charge data). */
export async function lessonRoster(supabase: SupabaseClient, lessonIds: string[]): Promise<RosterRow[]> {
  if (lessonIds.length === 0) return [];
  const { data, error } = await supabase.rpc("tutor_lesson_roster", { p_lesson_ids: lessonIds });
  if (error) throw error;
  return (data ?? []) as RosterRow[];
}
