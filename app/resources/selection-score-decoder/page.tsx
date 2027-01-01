"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import ToolPage from "@/app/components/site/ToolPage";

/**
 * Titanium Tutoring — Selection Score Decoder
 * Reveals how ATAR + UCAT + interview combine into a medicine selection outcome
 * across every Australian direct-entry program, and where a student's effort
 * pays off most for the school they're targeting.
 *
 * Illustrative model, not a prediction. Exact scaling is NOT published by most
 * schools — this models the LOGIC and trade-offs. Verify current figures every
 * cycle on official pages.
 */

type PillarKey = "a" | "u" | "i";

interface Uni {
  name: string;
  short: string;
  state: string;
  course: string;
  places: string | null;
  hurdle: number;
  hasUCAT: boolean;
  hasInterview: boolean;
  gateBy: string;
  disclosed: boolean;
  thresholdATAR: boolean;
  extra: string | null;
  w: Record<PillarKey, number>;
  flags: string[];
  note: string;
}

const UNIS: Record<string, Uni> = {
  // ---- SA (priority) ----
  adelaide: {
    name: "Adelaide University", short: "Adelaide", state: "SA", course: "BMedSt/MD",
    places: "136", hurdle: 90, hasUCAT: true, hasInterview: true, gateBy: "ucat",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.4, u: 0.2, i: 0.4 },
    flags: ["SA priority"],
    note: "Verified: final offer 40% academic, 20% UCAT, 40% interview. Interview invites are ranked on UCAT cognitive sections only, after you clear ATAR 90. No subject bonus for medicine. Only the Universities Equity Scheme (up to 5 pts) applies.",
  },
  flinders: {
    name: "Flinders University", short: "Flinders", state: "SA", course: "BClinSci/MD",
    places: null, hurdle: 95, hasUCAT: true, hasInterview: false, gateBy: "atar",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.9, u: 0.1, i: 0 },
    flags: ["No interview"],
    note: "Academic-dominant with a small UCAT weighting and NO interview. Progression to the MD depends on maintaining GPA. Illustrative, so verify on Flinders admissions.",
  },
  // ---- VIC ----
  monash: {
    name: "Monash University", short: "Monash", state: "VIC", course: "BMedSc/MD",
    places: null, hurdle: 90, hasUCAT: true, hasInterview: true, gateBy: "ucat",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.34, u: 0.33, i: 0.33 },
    flags: [],
    note: "Roughly even thirds (ATAR / UCAT / interview) at final offer; UCAT does about half the work for the interview invite. Chemistry + English prerequisites. Illustrative, so verify on Monash.",
  },
  // ---- NSW / ACT ----
  unsw: {
    name: "UNSW Sydney", short: "UNSW", state: "NSW", course: "BMed/MD",
    places: null, hurdle: 96, hasUCAT: true, hasInterview: true, gateBy: "ucat_atar",
    disclosed: true, thresholdATAR: false, extra: "Portfolio (unscored)", w: { a: 0.33, u: 0.33, i: 0.34 },
    flags: ["Process changing 2027–28"],
    note: "A true three-pillar school, with roughly equal ATAR / UCAT / interview. ATAR floor is 96 but ALSO counts in the final rank, so effort past the minimum still matters here (unusual). A program redesign is underway and the application portal is being discontinued. Verify on UNSW.",
  },
  usyd: {
    name: "University of Sydney", short: "USyd (DDMP)", state: "NSW", course: "Double Degree Medicine",
    places: null, hurdle: 99.95, hasUCAT: false, hasInterview: true, gateBy: "atar_interview",
    disclosed: true, thresholdATAR: true, extra: null, w: { a: 0, u: 0, i: 1.0 },
    flags: ["No UCAT", "ATAR 99.95"],
    note: "The '99.95 club': entry rests on a near-perfect ATAR plus interview, with no UCAT and very few places. Verify on USyd.",
  },
  wsucsu: {
    name: "Western Sydney / Charles Sturt JMP", short: "WSU/CSU", state: "NSW", course: "Joint Program in Medicine",
    places: null, hurdle: 95.5, hasUCAT: true, hasInterview: true, gateBy: "ucat",
    disclosed: true, thresholdATAR: true, extra: null, w: { a: 0, u: 0.25, i: 0.75 },
    flags: ["Interview-heavy"],
    note: "ATAR is a HURDLE only (95.5, or 93.5 for Greater Western Sydney). Final = 25% UCAT + 75% interview, and their UCAT formula weights Verbal Reasoning heavily. A strong communicator's best shot. Verify on the JMP page.",
  },
  newcastle: {
    name: "Newcastle / New England JMP", short: "Newcastle JMP", state: "NSW", course: "BMedSc/MD",
    places: "~170", hurdle: 94.3, hasUCAT: true, hasInterview: true, gateBy: "ucat",
    disclosed: false, thresholdATAR: true, extra: "PQA (written)", w: { a: 0, u: 0.4, i: 0.6 },
    flags: ["Rewards all-rounders"],
    note: "ATAR 94.3 (rural ~85–91.4) is a threshold only. UCAT cognitive ranks you for the assessment; the final offer combines UCAT, a written Personal Qualities Assessment and an MMI. SJT is excluded. Rewards a balanced profile over a UCAT maximiser. Weighting not officially published. Verify on the JMP page.",
  },
  // ---- QLD ----
  uq: {
    name: "University of Queensland", short: "UQ (provisional)", state: "QLD", course: "Provisional MD",
    places: null, hurdle: 95, hasUCAT: true, hasInterview: false, gateBy: "atar",
    disclosed: false, thresholdATAR: false, extra: null, w: { a: 0.6, u: 0.4, i: 0 },
    flags: ["No interview at entry"],
    note: "Provisional-entry places for school leavers on ATAR (min 95, competitive ~98.8) + UCAT, with no interview at the school-leaver stage. You then complete a UQ bachelor and progress to the MD via GPA and a GAMSAT threshold. Exact weighting not published. Verify on UQ.",
  },
  jcu: {
    name: "James Cook University", short: "JCU", state: "QLD", course: "MBBS",
    places: "~200", hurdle: 95, hasUCAT: false, hasInterview: true, gateBy: "atar",
    disclosed: false, thresholdATAR: false, extra: "Written application", w: { a: 0.7, u: 0, i: 0.3 },
    flags: ["No UCAT", "Rural/remote focus"],
    note: "No UCAT and no ATAR adjustment schemes. Selection weighs your whole academic record plus a written application about rural/remote and Indigenous-health intent, then interview. Built for students genuinely committed to regional practice. Prereqs: English, Maths Methods, Chemistry. Verify on JCU / QTAC.",
  },
  bond: {
    name: "Bond University", short: "Bond", state: "QLD", course: "BMedSt/MD (4y 8m)",
    places: "~180", hurdle: 96, hasUCAT: false, hasInterview: true, gateBy: "psychometric",
    disclosed: true, thresholdATAR: true, extra: "Psychometric test", w: { a: 0, u: 0, i: 1.0 },
    flags: ["No UCAT", "Full-fee"],
    note: "Private, full-fee, accelerated. ATAR ~96 only gates a psychometric test (about half of applicants proceed); the FINAL offer is 100% interview. Latest application deadline in the country. You can apply after ATAR results. Verify on Bond / QTAC.",
  },
  griffith: {
    name: "Griffith University / UniSC", short: "Griffith/UniSC", state: "QLD", course: "BMedSc → Griffith MD (provisional)",
    places: "~80", hurdle: 99.9, hasUCAT: true, hasInterview: false, gateBy: "atar",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.95, u: 0.05, i: 0 },
    flags: ["No interview", "ATAR 99.90"],
    note: "Selection is by academic rank. You need a 99.90 selection rank (small adjustments apply, max ~0.20). UCAT is optional and used only as a tie-breaker within an ATAR band; without a UCAT score you sit at the bottom of your band. No interview. Progress to the Griffith MD needs GPA 5.5. Offered at Griffith (Gold Coast / Nathan) and UniSC (Sunshine Coast). Verify on Griffith / UniSC / QTAC.",
  },
  // ---- WA ----
  uwa: {
    name: "University of Western Australia", short: "UWA", state: "WA", course: "BBiomed(Spec) → MD",
    places: "~103", hurdle: 98, hasUCAT: true, hasInterview: true, gateBy: "ucat",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.3, u: 0.2, i: 0.5 },
    flags: ["Interview-heavy", "WA preference"],
    note: "Direct Pathway via the Bachelor of Biomedicine. Final ranking 30% ATAR, 20% UCAT, 50% interview (metro min ATAR ~98–99). Progress to the MD needs GPA 5.5. Heavily prefers WA applicants. Verify on UWA.",
  },
  curtin: {
    name: "Curtin University", short: "Curtin", state: "WA", course: "B-MBBS",
    places: null, hurdle: 95, hasUCAT: true, hasInterview: true, gateBy: "casper",
    disclosed: true, thresholdATAR: false, extra: "CASPer", w: { a: 0.4, u: 0.2, i: 0.4 },
    flags: ["Uses CASPer"],
    note: "WA's only direct-entry undergrad medical degree. Interview invite = ATAR 35% + CASPer 35% + UCAT 30%; final offer = ATAR 40% + MMI 40% + UCAT 20%. Chemistry prerequisite. Verify on Curtin.",
  },
  // ---- NT ----
  cdu: {
    name: "Charles Darwin University", short: "Charles Darwin", state: "NT", course: "BClinSci → Flinders NTMP",
    places: "12", hurdle: 90, hasUCAT: true, hasInterview: false, gateBy: "atar",
    disclosed: true, thresholdATAR: false, extra: null, w: { a: 0.9, u: 0.1, i: 0 },
    flags: ["No interview", "NT / Indigenous quotas"],
    note: "The NT pathway (via SATAC): offers are ranked on ATAR 90% + a UCAT-derived score 10%, min ATAR 90 (85 for Indigenous applicants), with no interview, feeding the Flinders NT Medical Program. Only 12 places across NT-resident and First Nations sub-quotas. Note CDU has also launched a separate 40-place Menzies BClinSciMed/MD (min ATAR 85, WITH interviews): confirm which pathway you mean on CDU / SATAC.",
  },
  // ---- TAS ----
  utas: {
    name: "University of Tasmania", short: "UTAS", state: "TAS", course: "BMedSc/MD",
    places: null, hurdle: 95, hasUCAT: true, hasInterview: false, gateBy: "atar",
    disclosed: false, thresholdATAR: false, extra: null, w: { a: 0.85, u: 0.15, i: 0 },
    flags: ["No interview"],
    note: "Academic-primary, with UCAT as a secondary ranking factor and no interview. One of the more academically-driven pathways. Weighting not officially published. Illustrative, so verify on UTAS.",
  },
};

const STATE_ORDER = ["SA", "VIC", "NSW", "QLD", "WA", "NT", "TAS"];
const ATAR_MIN = 85; // allow rural/JMP thresholds below 90
const ATAR_MAX = 99.95;
const PILLARS: PillarKey[] = ["a", "u", "i"];

function clamp(x: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, x)); }
function academicSub(atar: number) { return clamp(((atar - 90) / (ATAR_MAX - 90)) * 100, 0, 100); }
function interviewBand(v: number) {
  if (v <= 50) return "Below typical";
  if (v <= 70) return "Typical";
  if (v <= 88) return "Strong";
  return "Exceptional";
}

// Compact status used by the Compare view (mirrors the Stage-1 logic).
function computeStatus(uni: Uni, atar: number, ucat: number) {
  if (atar < uni.hurdle) return "hurdle";
  if (uni.gateBy === "psychometric") return "likely";
  if (uni.gateBy === "atar_interview") return atar >= 99.9 ? "likely" : "borderline";
  if (uni.gateBy === "atar") {
    const margin = atar - uni.hurdle;
    if (margin >= 2.5 || uni.hurdle >= 99.5) return "likely";
    if (margin >= 0.5) return "borderline";
    return "unlikely";
  }
  const bump = uni.gateBy === "casper" ? -3 : 0;
  if (ucat >= 90 + bump) return "likely";
  if (ucat >= 78 + bump) return "borderline";
  return "unlikely";
}

function fitScore(uni: Uni, atar: number, ucat: number, interview: number) {
  const w = uni.w;
  const aSub = academicSub(atar);
  const uSub = uni.hasUCAT ? ucat : 0;
  const iSub = uni.hasInterview ? interview : 0;
  const cA = w.a * aSub, cU = w.u * uSub, cI = w.i * iSub;
  return { cA, cU, cI, composite: cA + cU + cI };
}

function shortStatus(status: string, uni: Uni) {
  if (status === "hurdle") return "ATAR too low";
  if (status === "likely") return uni.hasInterview ? "In range" : "Competitive";
  if (status === "borderline") return "Borderline";
  return "Long shot";
}

function Decoder() {
  const [mode, setMode] = useState<"decode" | "compare">("decode");
  const [uniKey, setUniKey] = useState("adelaide");
  const [atar, setAtar] = useState(96.0);
  const [ucat, setUcat] = useState(75);
  const [interview, setInterview] = useState(65);

  const uni = UNIS[uniKey];
  const w = uni.w;

  const aSub = academicSub(atar);
  const uSub = uni.hasUCAT ? ucat : 0;
  const iSub = uni.hasInterview ? interview : 0;

  const cA = w.a * aSub;
  const cU = w.u * uSub;
  const cI = w.i * iSub;
  const composite = cA + cU + cI;

  const clearsHurdle = atar >= uni.hurdle;

  // ---- Stage 1: the gate ----
  let s1: { status: string; label: string; detail: string } = { status: "unlikely", label: "", detail: "" };
  if (!clearsHurdle) {
    s1 = {
      status: "hurdle",
      label: `ATAR below the ${uni.hurdle.toFixed(uni.hurdle % 1 ? 2 : 0)} minimum`,
      detail: "The door doesn't open here until you clear the ATAR threshold. Nothing else counts before that.",
    };
  } else if (uni.gateBy === "psychometric") {
    s1 = {
      status: "likely",
      label: "You'd be invited to the psychometric test",
      detail: "ATAR only unlocks Bond's psychometric test. About half of eligible applicants go through. Your ATAR does no more work after this point; the offer is 100% interview.",
    };
  } else if (uni.gateBy === "atar_interview") {
    const clubbed = atar >= 99.9;
    s1 = {
      status: clubbed ? "likely" : "borderline",
      label: clubbed ? "In range for the '99.95 club'" : "Below the near-perfect ATAR needed",
      detail: "This pathway is almost entirely about a near-perfect ATAR plus interview. Without ~99.95, it's effectively closed.",
    };
  } else if (uni.gateBy === "atar") {
    const margin = atar - uni.hurdle;
    const strong = margin >= 2.5 || uni.hurdle >= 99.5; // clearing a 99.5+ rank is itself competitive
    const ok = margin >= 0.5;
    s1 = {
      status: strong ? "likely" : ok ? "borderline" : "unlikely",
      label: strong ? "Competitive on academics" : ok ? "In the mix" : "Only just over the line",
      detail: uni.hasInterview
        ? "A strong academic record (plus the written application) drives selection here, with no UCAT involved."
        : "No interview and little or no UCAT, so a strong, consistent ATAR does almost all the work.",
    };
  } else {
    // UCAT-driven gate (ucat / ucat_atar / casper)
    const bump = uni.gateBy === "casper" ? -3 : 0; // CASPer/ATAR share the load, so UCAT bar is a touch lower
    if (ucat >= 90 + bump) {
      s1 = { status: "likely", label: "Likely to rank for an interview", detail: gateDetail(uni, "high") };
    } else if (ucat >= 78 + bump) {
      s1 = { status: "borderline", label: "Borderline for an interview", detail: gateDetail(uni, "mid") };
    } else {
      s1 = { status: "unlikely", label: "Below the usual interview range", detail: gateDetail(uni, "low") };
    }
  }

  // ---- Stage 2 positioning (qualitative, never a probability) ----
  let band: { label: string; tone: "" | "is-borderline" | "is-unlikely" };
  if (composite >= 78) band = { label: "Within the competitive range", tone: "" };
  else if (composite >= 62) band = { label: "Borderline", tone: "is-borderline" };
  else band = { label: "Below the typical successful profile", tone: "is-unlikely" };

  // ---- Lever analysis ----
  const trainability: Record<PillarKey, number> = { a: 0.5, u: 1.0, i: 1.0 };
  const meta: Record<PillarKey, { name: string; color: string; tip: string }> = {
    a: { name: "ATAR / academic", color: "var(--a)", tip: "Consistency, smart subjects, acceleration." },
    u: { name: "UCAT", color: "var(--u)", tip: "Months of timed practice + reviewing every mistake." },
    i: { name: "Interview", color: "var(--i)", tip: "Practise out loud with a real person; structure over scripts." },
  };
  const subs: Record<PillarKey, number> = { a: aSub, u: uSub, i: iSub };
  const pillars = PILLARS.map((k) => {
    const weight = w[k];
    const headroom = (100 - subs[k]) / 100;
    return { key: k, ...meta[k], weight, sub: subs[k], lever: weight * headroom * trainability[k] };
  });
  const active = pillars.filter((p) => p.weight > 0);
  const maxLever = Math.max(...active.map((p) => p.lever), 0.0001);
  const ranked = [...active].sort((x, y) => y.lever - x.lever);

  let leverHero: React.ReactNode;
  if (!clearsHurdle) {
    leverHero = (<>Get your ATAR to the <strong>{uni.hurdle}</strong> threshold. Nothing else counts until you clear it.</>);
  } else if (uni.thresholdATAR && ranked.length) {
    leverHero = (<>Your ATAR just needs to clear the bar here. Your biggest lever is <strong>{ranked[0].name}</strong>.</>);
  } else if (ranked.length) {
    leverHero = (<>Your biggest lever right now: <strong>{ranked[0].name}</strong>.</>);
  } else {
    leverHero = <>Clear the threshold and the rest follows.</>;
  }

  const groups = STATE_ORDER.map((st) => ({
    st,
    items: Object.entries(UNIS).filter(([, u]) => u.state === st),
  }));
  const sliders = { atar, ucat, interview, setAtar, setUcat, setInterview };
  const stage1 = uni.gateBy === "psychometric" ? "Do you reach the psychometric test?"
    : !uni.hasInterview ? "Do you rank on academics?"
    : "Do you get an interview?";

  return (
    <div className="tl tl-wide sd">
      <div className="sd-head">
        <h1>What does each medical school want from you?</h1>
        <p className="tt-lead">Every school weighs your ATAR, UCAT and interview differently. Pick one, move the sliders, and see where your effort counts most.</p>
        <div className="tt-pills" role="group" aria-label="View">
          <button type="button" aria-pressed={mode === "decode"} className={`tt-pill${mode === "decode" ? " is-on" : ""}`} onClick={() => setMode("decode")}>One school</button>
          <button type="button" aria-pressed={mode === "compare"} className={`tt-pill${mode === "compare" ? " is-on" : ""}`} onClick={() => setMode("compare")}>Compare all {Object.keys(UNIS).length}</button>
        </div>
      </div>

      {mode === "decode" ? (
        <>
          <div className="sd-unis">
            {groups.map((g) => (
              <div key={g.st} role="group" aria-label={g.st}>
                {g.st}
                <div className="tt-pills">
                  {g.items.map(([key, u]) => (
                    <button type="button" key={key} aria-pressed={key === uniKey} className={`tt-pill${key === uniKey ? " is-on" : ""}`} onClick={() => setUniKey(key)}>{u.short}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="sd-glance">
            <div><h2>{uni.name}</h2><p>{uni.course}</p></div>
            <dl>
              <Fact label="Minimum ATAR" value={uni.hurdle.toFixed(uni.hurdle % 1 ? 2 : 0)} />
              <Fact label="UCAT" value={uni.hasUCAT ? "Yes" : "No"} />
              <Fact label="Interview" value={uni.hasInterview ? "Yes" : "No"} />
              {uni.extra && <Fact label="Also" value={uni.extra} />}
              {uni.places && <Fact label="Places" value={uni.places} />}
            </dl>
          </div>
          {(uni.flags.length > 0 || !uni.disclosed) && (
            <div className="sd-flags">
              {uni.flags.map((f) => <span key={f}>{f}</span>)}
              {!uni.disclosed && <span>Weighting not officially published</span>}
            </div>
          )}

          <div className="sd-grid">
            <div className="sd-panel sd-you">
              <h3>You</h3>
              <ProfileSliders {...sliders} uni={uni} />
              <div className="sd-weights">
                <p>What the final offer is made of</p>
                <Weight pillar="a" label="Academic" value={uni.thresholdATAR && w.a === 0 ? "Gate only" : percent(w.a)} />
                <Weight pillar="u" label="UCAT" value={uni.hasUCAT ? percent(w.u) : "None"} />
                <Weight pillar="i" label="Interview" value={uni.hasInterview ? percent(w.i) : "None"} />
              </div>
            </div>

            <div>
              <div className={`sd-panel sd-gate-${s1.status}`}>
                <h3>First: {stage1.charAt(0).toLowerCase() + stage1.slice(1)}</h3>
                <p className="sd-verdict">{s1.label}</p>
                <p>{s1.detail}</p>
              </div>

              <div className="sd-panel">
                <h3>Then: the final offer</h3>
                <div className="sd-score"><p><b>{Math.round(composite)}</b> out of 100</p><span className={`tl-tag ${band.tone}`}>{band.label}</span></div>
                <Bar a={cA} u={cU} i={cI} label={`${Math.round(composite)} out of 100`} />
                <div className="sd-key">
                  {w.a > 0 && <KeyItem pillar="a" label={`Academic ${cA.toFixed(1)}`} />}
                  {uni.hasUCAT && w.u > 0 && <KeyItem pillar="u" label={`UCAT ${cU.toFixed(1)}`} />}
                  {uni.hasInterview && w.i > 0 && <KeyItem pillar="i" label={`Interview ${cI.toFixed(1)}`} />}
                </div>
                <p>{stage2Insight(uni)}</p>
              </div>

              <div className="sd-panel">
                <h3>Where your next 100 hours count most</h3>
                <p className="sd-verdict">{leverHero}</p>
                {ranked.map((p) => (
                  <div className="sd-lever" key={p.key}>
                    <div><b>{p.name}</b><span>{percent(p.weight)} of the offer</span></div>
                    <div className="sd-bar"><i style={{ width: `${(p.lever / maxLever) * 100}%`, background: p.color }} /></div>
                    <p>{p.tip}</p>
                  </div>
                ))}
                <p className="tl-small">Ranked by how much it counts, how much room you have, and how trainable it is.</p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <CompareSection {...sliders} />
      )}

      <div className="tl-box">
        {mode === "decode" && <p><strong>{uni.short}.</strong> {uni.note}</p>}
        <p className="tl-small" style={{ marginTop: mode === "decode" ? 12 : 0 }}>
          This is a teaching model, not a prediction. Most schools don’t publish exactly how they scale scores, and figures change every cycle. Check{" "}
          <a href="https://www.satac.edu.au" target="_blank" rel="noreferrer">SATAC</a>, <a href="https://www.ucat.edu.au" target="_blank" rel="noreferrer">UCAT ANZ</a>,{" "}
          <a href="https://www.uac.edu.au" target="_blank" rel="noreferrer">UAC</a>, <a href="https://www.qtac.edu.au" target="_blank" rel="noreferrer">QTAC</a> and the university before you apply.
        </p>
      </div>
    </div>
  );
}

function gateDetail(uni: Uni, level: "high" | "mid" | "low") {
  if (uni.gateBy === "casper")
    return level === "high"
      ? "Curtin ranks the interview invite on ATAR 35% + CASPer 35% + UCAT 30%, so a strong UCAT helps, but CASPer and ATAR share the load."
      : "Curtin blends ATAR, CASPer and UCAT for the invite, so don't neglect the CASPer situational-judgement test.";
  if (uni.gateBy === "ucat_atar")
    return "UNSW ranks the interview invite on ATAR and UCAT together, with UCAT doing the heavy lifting. It is a rare school where a higher ATAR still helps you here.";
  if (uni.short === "WSU/CSU")
    return "The JMP formula weights Verbal Reasoning about double, so a lopsided UCAT can still get you in if your VR is strong.";
  if (uni.short === "Newcastle JMP")
    return "UCAT cognitive ranks you, but the written PQA and MMI decide the offer, so take the SJT and personal-qualities side seriously.";
  return level === "high"
    ? "Your UCAT is doing all the ranking here. Clearing the ATAR minimum is enough at this stage."
    : level === "mid"
    ? "You're near the UCAT range that ranks for interview. The line moves yearly and differs by state."
    : "At most UCAT-gated schools this rarely ranks for interview. A higher UCAT is the unlock.";
}

function stage2Insight(uni: Uni) {
  if (!uni.hasInterview) return "No interview here. Your academic rank carries almost the entire decision.";
  if (uni.thresholdATAR && !uni.hasUCAT) return "Your ATAR only opened the door. From here the interview is everything.";
  if (uni.thresholdATAR) return "Your ATAR is spent once it clears the bar. UCAT and interview do all the real work.";
  if (uni.gateBy === "ucat_atar") return "Every pillar counts, and unusually your ATAR keeps working past the minimum. No single weakness is survivable.";
  return "UCAT alone decides who gets an interview, then shrinks to a slice of the final offer. Your interview and ATAR do most of the work from there.";
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
const tone = (pillar: PillarKey) => ({ "--c": `var(--${pillar})` }) as CSSProperties;

/** 1st, 2nd, 3rd, 11th. */
function ordinal(n: number) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function Weight({ pillar, label, value }: { pillar: PillarKey; label: string; value: string }) {
  return <div style={tone(pillar)}><b>{value}</b>{label}</div>;
}

function KeyItem({ pillar, label }: { pillar: PillarKey; label: string }) {
  return <span style={tone(pillar)}>{label}</span>;
}

function Bar({ a, u, i, label }: { a: number; u: number; i: number; label: string }) {
  return (
    <div className="sd-bar" role="img" aria-label={label}>
      <i style={{ width: `${a}%`, background: "var(--a)" }} />
      <i style={{ width: `${u}%`, background: "var(--u)" }} />
      <i style={{ width: `${i}%`, background: "var(--i)" }} />
    </div>
  );
}

interface SliderProps {
  atar: number; ucat: number; interview: number;
  setAtar: (n: number) => void; setUcat: (n: number) => void; setInterview: (n: number) => void;
}

function Slider({ pillar, label, shown, text, note, off, ...range }: {
  pillar: PillarKey; label: string; shown: string; text: string; note?: string; off?: boolean;
  min: number; max: number; step: number; value: number; onValue: (n: number) => void;
}) {
  const { onValue, ...input } = range;
  return (
    <div className={`sd-field${off ? " is-off" : ""}`} style={tone(pillar)}>
      <div><label htmlFor={`sd-${pillar}`}>{label}</label><b>{shown}</b></div>
      <input id={`sd-${pillar}`} type="range" {...input} disabled={off} aria-valuetext={text} onChange={(e) => onValue(Number(e.target.value))} />
      {note && <p>{note}</p>}
    </div>
  );
}

function ProfileSliders({ atar, ucat, interview, setAtar, setUcat, setInterview, uni }: SliderProps & { uni: Uni | null }) {
  const noUcat = uni ? !uni.hasUCAT : false;
  const noInterview = uni ? !uni.hasInterview : false;
  return (
    <>
      <Slider pillar="a" label="Predicted ATAR" shown={atar.toFixed(2)} text={atar.toFixed(2)} min={ATAR_MIN} max={ATAR_MAX} step={0.05} value={atar} onValue={setAtar}
        note={uni?.thresholdATAR ? "You only need to clear the minimum here. Going higher doesn’t lift your rank." : undefined} />
      <Slider pillar="u" label="UCAT percentile" shown={noUcat ? "Not used" : ordinal(ucat)} text={ordinal(ucat)} min={1} max={99} step={1} value={ucat} onValue={setUcat} off={noUcat} />
      <Slider pillar="i" label="Interview" shown={noInterview ? "Not used" : interviewBand(interview)} text={interviewBand(interview)} min={0} max={100} step={1} value={interview} onValue={setInterview} off={noInterview} />
    </>
  );
}

function CompareSection(props: SliderProps) {
  const { atar, ucat, interview } = props;
  const rows = Object.entries(UNIS).map(([key, u]) => {
    const f = fitScore(u, atar, ucat, interview);
    return { key, u, ...f, status: computeStatus(u, atar, ucat) };
  });
  const rank: Record<string, number> = { likely: 3, borderline: 2, unlikely: 1, hurdle: 0 };
  rows.sort((a, b) => (rank[b.status] - rank[a.status]) || (b.composite - a.composite));

  const prof: Record<PillarKey, number> = { a: academicSub(atar), u: ucat, i: interview };
  const strongestKey = [...PILLARS].sort((x, y) => prof[y] - prof[x])[0];
  const strongName = { a: "ATAR", u: "UCAT", i: "interview" }[strongestKey];
  const bestNames = rows.filter((r) => r.status !== "hurdle").slice(0, 2).map((r) => r.u.short);

  return (
    <>
      <div className="sd-panel"><div className="sd-fields-row"><ProfileSliders {...props} uni={null} /></div></div>
      <h2>Your strength is your {strongName}.{bestNames.length > 0 && ` Best fits: ${bestNames.join(" and ")}.`}</h2>
      <div className="sd-key"><KeyItem pillar="a" label="Academic" /><KeyItem pillar="u" label="UCAT" /><KeyItem pillar="i" label="Interview" /><p className="tl-small">A longer bar means a better fit with that school’s formula, out of 100.</p></div>
      <ol className="sd-rows">
        {rows.map((r, i) => (
          <li key={r.key}>
            <i aria-hidden="true">{i + 1}</i>
            <div><strong>{r.u.short}</strong><small>{r.u.state}, {r.u.hasUCAT ? "UCAT" : "no UCAT"}, {r.u.hasInterview ? "interview" : "no interview"}</small></div>
            <Bar a={r.cA} u={r.cU} i={r.cI} label={`Fit ${Math.round(r.composite)} out of 100`} />
            <b>{Math.round(r.composite)}</b>
            <span className={`tl-tag is-${r.status}`}>{shortStatus(r.status, r.u)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function Page() {
  return (
    <ToolPage path="/resources/selection-score-decoder" name="Selection score decoder" closing={{ heading: "Now build the plan", body: "Tell us your ATAR target and the schools you want. We will tell you where we would start." }}>
      <Decoder />
    </ToolPage>
  );
}
