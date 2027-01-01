"use client";

import { useState, useEffect, useRef } from "react";
import ToolPage from "@/app/components/site/ToolPage";
import { useScreenTop } from "@/app/components/site/useScreenTop";

/**
 * Titanium Tutoring — The UCAT Gauntlet
 * A live, timed taste of the UCAT. One question at a time, on the REAL
 * per-question clock for its section — then the reveal shows how little time
 * the actual test gives you.
 *
 * Every question here is ORIGINAL, written in the UCAT style — no real UCAT
 * items are reproduced. Section structure/timing verified against 2026 UCAT ANZ
 * sources; re-check ucat.edu.au each cycle.
 */

interface Section {
  name: string; abbr: string;
  q: number; min: number; sec: number;
  tests: string; myth: string;
}

const SECTIONS: Record<string, Section> = {
  VR: {
    name: "Verbal Reasoning", abbr: "VR",
    q: 44, min: 22, sec: 30,
    tests: "Reading passages fast and answering using only the information given.",
    myth: "“I read a lot, I'll be fine.” It rewards speed and resisting assumptions, not vocabulary.",
  },
  DM: {
    name: "Decision Making", abbr: "DM",
    q: 35, min: 37, sec: 63,
    tests: "Logic: syllogisms, puzzles, Venn diagrams, probability and argument strength.",
    myth: "“More seconds per question means it's easier.” It carries the heaviest reasoning load of any section.",
  },
  QR: {
    name: "Quantitative Reasoning", abbr: "QR",
    q: 36, min: 26, sec: 43,
    tests: "Interpreting data and applied arithmetic, with a slow on-screen calculator.",
    myth: "“I'm good at maths.” It's about reading data fast and setting up the sum, not hard maths.",
  },
  SJT: {
    name: "Situational Judgement", abbr: "SJT",
    q: 69, min: 26, sec: 23,
    tests: "Judging how appropriate or important responses are in healthcare scenarios.",
    myth: "“Just use common sense.” It's calibrated against expert consensus and reported separately.",
  },
};
const TOTAL_Q = Object.values(SECTIONS).reduce((s, x) => s + x.q, 0); // 184

interface Question {
  sec: string;
  passage?: string;
  context?: string;
  prompt: string;
  statement?: string;
  options: string[];
  answer: number;
  explain: string;
}

// All questions original, written in the UCAT style.
const QUESTIONS: Question[] = [
  {
    sec: "VR",
    passage:
      "The Kestrel Ridge wind farm began operating in 2019 with 40 turbines. In its first year it produced enough electricity to power around 22,000 homes. A community fund, financed by 1.5% of the farm's annual revenue, distributes grants to nearby towns each December. In 2023 the operator announced a second stage that would add 25 turbines by 2026.",
    prompt: "Based on the passage, is the following statement true, false, or can't tell?",
    statement: "The Kestrel Ridge wind farm powered more than 22,000 homes in 2020.",
    options: ["True", "False", "Can't tell"],
    answer: 2,
    explain:
      "The passage gives output only for the first year (2019): “around 22,000 homes.” It says nothing about 2020, which could be higher or lower. With no information given, the answer is Can't tell. Assuming the figure carries forward is the classic VR trap.",
  },
  {
    sec: "DM",
    prompt:
      "All second-year radiography students at Northbridge complete a placement at St Aldwyn's Hospital. No one who completes a placement at St Aldwyn's may also work a paid shift there in the same semester. Priya is a second-year radiography student at Northbridge this semester.",
    statement: "Which conclusion follows logically?",
    options: [
      "Priya may work a paid shift at St Aldwyn's this semester.",
      "Priya cannot work a paid shift at St Aldwyn's this semester.",
      "Priya is not doing a placement this semester.",
      "Priya works a paid shift somewhere other than St Aldwyn's.",
    ],
    answer: 1,
    explain:
      "Chain the rules: second-year ⇒ placement at St Aldwyn's; placement there ⇒ no paid shift there this semester. So Priya cannot. Option 3 contradicts the first rule; option 4 is unsupported (we know nothing about other jobs).",
  },
  {
    sec: "QR",
    context: "A hospital emergency department recorded 4,200 presentations in 2022 and 4,830 in 2023.",
    prompt: "What was the percentage increase in presentations from 2022 to 2023?",
    options: ["12%", "13%", "15%", "630%"],
    answer: 2,
    explain:
      "Percentage change = increase ÷ original × 100. The increase is 4,830 − 4,200 = 630, so 630 ÷ 4,200 = 0.15 = 15%. The 630 option is the raw increase, not a percentage: an easy grab under time pressure.",
  },
  {
    sec: "VR",
    passage:
      "Ferns in the Dalby Gorge reserve are monitored by volunteers who record leaf counts each spring. The reserve bans dogs year-round. Since 2018, three new fern species have been identified there, two of them previously thought to grow only in tropical regions.",
    prompt: "Based on the passage, is the following statement true, false, or can't tell?",
    statement: "All three fern species identified since 2018 were previously believed to grow only in tropical regions.",
    options: ["True", "False", "Can't tell"],
    answer: 1,
    explain:
      "The passage says two of the three were previously thought tropical-only, so “all three” is directly contradicted. Because the text gives you enough to reject it, the answer is False, not Can't tell.",
  },
  {
    sec: "DM",
    prompt:
      "Four registrars (Wu, Xavier, Yun and Zade) are each on call on one of four consecutive nights, Monday to Thursday. Wu is on call earlier in the week than Yun. Xavier is on call on Wednesday. Zade is not on call on Monday.",
    statement: "Who is on call on Monday?",
    options: ["Wu", "Xavier", "Yun", "Zade"],
    answer: 0,
    explain:
      "Xavier is Wednesday, so not Monday. Zade is ruled out of Monday. Yun can't be Monday because Wu must be earlier than Yun, and nothing is earlier than Monday. That leaves Wu on Monday.",
  },
  {
    sec: "QR",
    context: "A 500 mL bag of IV fluid is set to infuse over 4 hours through a giving set that delivers 20 drops per mL.",
    prompt: "Approximately how many drops per minute is that?",
    options: ["21 drops/min", "42 drops/min", "125 drops/min", "250 drops/min"],
    answer: 1,
    explain:
      "Total drops = 500 mL × 20 drops/mL = 10,000 drops. Over 4 hours = 240 minutes, that's 10,000 ÷ 240 ≈ 42 drops per minute. Two steps, one slow calculator, ~43 seconds: that's QR.",
  },
];

interface Result { sec: string; correct: boolean; inTime: boolean; answered: boolean }

function Timer({ frac, seconds }: { frac: number; seconds: number }) {
  return (
    <div className={`tl-clock${frac <= 0.25 ? " is-low" : ""}`} role="timer" aria-label="Seconds left">
      <b>{Math.ceil(seconds)}</b>
      <span><i style={{ width: `${frac * 100}%` }} /></span>
    </div>
  );
}

function Gauntlet() {
  const [screen, setScreen] = useState<"intro" | "question" | "reveal" | "summary">("intro");
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const lock = useRef(false);
  const box = useScreenTop(screen + qIndex);

  const q = QUESTIONS[qIndex];
  const sec = q ? SECTIONS[q.sec] : null;

  function startQuestion(idx: number) {
    lock.current = false;
    setQIndex(idx);
    setSelected(null);
    setTimedOut(false);
    setTimeLeft(SECTIONS[QUESTIONS[idx].sec].sec);
    setScreen("question");
  }

  function finish(choice: number | null) {
    if (lock.current) return;
    lock.current = true;
    const correct = choice === q.answer;
    const inTime = choice !== null && timeLeft > 0;
    setSelected(choice);
    setTimedOut(choice === null);
    setResults((r) => [...r, { sec: q.sec, correct, inTime, answered: choice !== null }]);
    setScreen("reveal");
  }

  // Countdown driver
  useEffect(() => {
    if (screen !== "question") return;
    if (timeLeft <= 0) { finish(null); return; }
    const id = setTimeout(() => setTimeLeft((t) => Math.max(0, Math.round((t - 0.1) * 10) / 10)), 100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, timeLeft]);

  // Keyboard answer selection (A–D or 1–4) — real UCAT lets you keep hands on keys
  useEffect(() => {
    if (screen !== "question") return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      let idx = -1;
      if (k >= "1" && k <= "9") idx = parseInt(k, 10) - 1;
      else if (k >= "a" && k <= "z") idx = k.charCodeAt(0) - 97;
      if (idx >= 0 && idx < q.options.length) { e.preventDefault(); finish(idx); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, qIndex]);

  function restart() {
    setResults([]);
    lock.current = false;
    setScreen("intro");
  }

  const correctCount = results.filter((r) => r.correct).length;
  const inTimeCount = results.filter((r) => r.inTime).length;

  return (
    <div className="tl" ref={box} tabIndex={-1}>
      {screen !== "intro" && <h1 className="tt-sr">UCAT Gauntlet</h1>}

      {screen === "intro" && (
        <div className="tl-screen">
          <h1>Think you can wing the UCAT?</h1>
          <p className="tt-lead">Six questions on the real clock. No sign-up, under five minutes.</p>
          <ul className="tl-facts">
            {Object.values(SECTIONS).map((s) => <li key={s.abbr}><b>{s.sec}s</b>a question in {s.name}</li>)}
          </ul>
          <button type="button" className="tt-btn" onClick={() => startQuestion(0)}>Start the clock</button>
        </div>
      )}

      {screen === "question" && sec && (
        <div className="tl-screen">
          <div className="tl-bar"><span className="tl-tag">{sec.name}</span><span>Question {qIndex + 1} of {QUESTIONS.length}</span></div>
          <Timer frac={timeLeft / sec.sec} seconds={timeLeft} />
          {q.passage && <p className="tl-box">{q.passage}</p>}
          {q.context && <p className="tl-box">{q.context}</p>}
          <p className={q.statement ? undefined : "tl-ask"}>{q.prompt}</p>
          {q.statement && <p className="tl-ask">{q.statement}</p>}
          <div className="tl-options">
            {q.options.map((opt, i) => (
              <button type="button" key={opt} className="tl-option" onClick={() => finish(i)}><i aria-hidden="true">{String.fromCharCode(65 + i)}</i>{opt}</button>
            ))}
          </div>
          <p className="tl-small tl-keys">On a keyboard, press A to {String.fromCharCode(64 + q.options.length)}.</p>
        </div>
      )}

      {screen === "reveal" && sec && (
        <div className="tl-screen">
          <div className="tl-bar">
            <span className={`tl-tag ${timedOut ? "" : selected === q.answer ? "tl-good" : "tl-bad"}`}>{timedOut ? "Out of time" : selected === q.answer ? "Correct" : "Not quite"}</span>
            <span>{sec.name}</span>
          </div>
          <p className="tl-ask">{q.statement ?? q.prompt}</p>
          <div className="tl-options">
            {q.options.map((opt, i) => {
              const right = i === q.answer;
              const wrong = i === selected && !right;
              return (
                <div key={opt} className={`tl-option${right ? " is-right" : wrong ? " is-wrong" : ""}`}>
                  <i aria-hidden="true">{String.fromCharCode(65 + i)}</i>{opt}
                  {right && <em>Answer</em>}{wrong && <em>You</em>}
                </div>
              );
            })}
          </div>
          <p>{q.explain}</p>
          <div className="tl-box"><strong>That was one.</strong> The real {sec.name} section is {sec.q} questions in {sec.min} minutes.</div>
          {qIndex < QUESTIONS.length - 1
            ? <button type="button" className="tt-btn" onClick={() => startQuestion(qIndex + 1)}>Next question</button>
            : <button type="button" className="tt-btn" onClick={() => setScreen("summary")}>See your result</button>}
        </div>
      )}

      {screen === "summary" && (
        <div className="tl-screen">
          <h2>{correctCount} of {QUESTIONS.length} right, {inTimeCount} answered in time</h2>
          <p>That was six questions. The real UCAT is {TOTAL_Q} in under two hours, with a timer on every section and no marks lost for guessing.</p>
          <table className="tl-table">
            <thead><tr><th scope="col">Section</th><th scope="col">Questions</th><th scope="col">Minutes</th><th scope="col">Each</th></tr></thead>
            <tbody>
              {Object.values(SECTIONS).map((s) => <tr key={s.abbr}><th scope="row">{s.name}</th><td>{s.q}</td><td>{s.min}</td><td>{s.sec}s</td></tr>)}
            </tbody>
          </table>
          <div>
            <h3>The good news: you can train for it</h3>
            <ul className="tl-list" style={{ marginTop: 14 }}>
              <li>Start 3 to 4 months out, not two weeks.</li>
              <li>Learn a method for each question type before you chase speed.</li>
              <li>Practise against the clock from early on.</li>
              <li>Review every mistake and look for the pattern.</li>
              <li>Sit full-length mocks, so two hours of focus feels normal.</li>
              <li>Get used to flagging a question and moving on.</li>
            </ul>
          </div>
          <div className="tt-actions">
            <a className="tt-btn" href="/downloads/UCAT-Error-Log-Titanium-Tutoring.xlsx" download>Download our error log</a>
            <button type="button" className="tt-btn tt-btn-line" onClick={restart}>Run it again</button>
          </div>
          <p className="tl-small">Questions are our own, in the UCAT style. Timings are for the 2026 UCAT ANZ. Check <a href="https://www.ucat.edu.au" target="_blank" rel="noreferrer">ucat.edu.au</a> for yours.</p>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ToolPage path="/resources/ucat-gauntlet" name="UCAT Gauntlet" closing={{ heading: "Want a plan for the UCAT?", body: "We will build one around your timeline and your weakest subtest." }}>
      <Gauntlet />
    </ToolPage>
  );
}
