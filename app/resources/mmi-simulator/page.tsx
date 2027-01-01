"use client";

import { useState, useEffect } from "react";
import ToolPage from "@/app/components/site/ToolPage";
import { useScreenTop } from "@/app/components/site/useScreenTop";

/**
 * Titanium Tutoring — The MMI Simulator
 * A realistic, timed run at a Multiple Mini Interview station: read the scenario
 * on the prep clock, answer OUT LOUD on the response clock, then see what
 * assessors were actually scoring — the rubric, a non-scripted approach, and the
 * common mistakes.
 *
 * All scenarios are original. Real MMI structure verified against Australian
 * med-school pages (e.g. UWA: 8 × 7-min stations, ~2 min reading + 5 min
 * answering; Curtin: 8 × 8-min, ~2 min + 6 min). Verify current formats yearly.
 */

interface Station {
  type: string; prep: number; response: number;
  prompt: string; followUps: string[]; scoring: string[];
  approach: string; mistakes: string[];
}

const STATIONS: Record<string, Station> = {
  friend: {
    type: "Ethical scenario", prep: 60, response: 240,
    prompt:
      "A close friend, who is also applying for medicine, confides that they exaggerated their volunteering hours on their application because they were afraid they wouldn't be competitive. They ask you to keep it to yourself. How would you respond to your friend, and how do you think about this situation?",
    followUps: [
      "Does it change your view if the application has already been submitted?",
      "What if it were a tiny exaggeration versus a large one?",
      "What would you do if they refused to correct it?",
    ],
    scoring: [
      "Names the tension: loyalty to a friend vs honesty and fairness",
      "Considers everyone affected: your friend, other applicants, patient trust in doctors",
      "Reasons it through rather than snapping to a verdict",
      "Responds with empathy, not judgement",
      "Holds integrity while staying supportive",
      "Acknowledges it's genuinely hard",
    ],
    approach:
      "Say the tension out loud: loyalty to a friend against honesty and fairness. Show you understand why they did it without endorsing it. Walk through who's affected: your friend, the applicants they're ranked against, and the trust patients place in doctors' integrity. Land on a reasoned position. Encourage them to correct it and explain why it matters, while staying their friend. Assessors want your reasoning and your humanity, not a snap verdict.",
    mistakes: [
      "Jumping straight to “report them” with no empathy",
      "Excusing it completely out of loyalty",
      "Treating it like a knowledge question with one right answer",
      "Being preachy, or ignoring how your friend feels",
    ],
  },
  comfort: {
    type: "Communication", prep: 60, response: 240,
    prompt:
      "A Year 9 student you mentor has just found out they failed an important exam. They're visibly upset and keep saying they're “not smart enough” to ever do well. Talk through how you'd handle this conversation. You may speak as if you're talking to them.",
    followUps: [
      "How do you balance comforting them with being honest?",
      "What if they start crying?",
      "How would you end the conversation?",
    ],
    scoring: [
      "Acknowledges the emotion before trying to fix anything",
      "Listens and asks, rather than lecturing",
      "Uses warm, clear, non-patronising language",
      "Reframes the “not smart enough” story without dismissing it",
      "Offers a concrete next step, not empty reassurance",
      "Reads and responds to the person in front of them",
    ],
    approach:
      "Lead with the feeling, not the solution: name and acknowledge how they feel before problem-solving. Ask open questions and actually listen. Gently challenge the “not smart enough” story with evidence and a growth framing, without brushing their feelings aside. Offer a concrete next step you'd take together. Warmth and honesty, not toxic positivity.",
    mistakes: [
      "Launching into advice before acknowledging feelings",
      "Empty reassurance (“you'll be fine”)",
      "Talking down to them",
      "Making it about you (“when I failed…”) too early",
    ],
  },
  motivation: {
    type: "Motivation for medicine", prep: 45, response: 240,
    prompt:
      "Why do you want to study medicine? Take a moment to gather your thoughts, then answer as you would to an interviewer.",
    followUps: [
      "What do you think you'd find hardest about a medical career?",
      "What's your understanding of what a doctor's day is actually like?",
      "What else did you consider, and why medicine over that?",
    ],
    scoring: [
      "Genuine, specific motivation, not clichés",
      "Realistic grasp of the profession, including the hard parts",
      "Backed by real experience or reflection, not just assertions",
      "Self-aware",
      "Sounds authentic, not rehearsed",
      "Balances people, science and service",
    ],
    approach:
      "Skip “I want to help people” as your whole answer: everyone says it. Anchor in something specific and true to you: an experience that shifted how you see medicine, and what you took from it. Show you understand the reality (the pressure, the lifelong learning, the hard days) and choose it anyway. Tie together people, science and service. Reflection beats a polished script every time.",
    mistakes: [
      "Clichés with no substance (“since I was five…”)",
      "An idealised view that ignores the hard parts",
      "Listing achievements instead of reflecting",
      "A rehearsed script that sounds robotic",
    ],
  },
  teamwork: {
    type: "Teamwork & reflection", prep: 45, response: 240,
    prompt:
      "Describe a time you were part of a team that wasn't working well. What was your role, what did you do, and what did you learn?",
    followUps: [
      "What would you do differently now?",
      "How did you handle the disagreement?",
      "What did that teach you about yourself?",
    ],
    scoring: [
      "Picks a real, specific example, not a polished “we won” story",
      "Honest about the difficulty",
      "Focuses on their own contribution and reasoning",
      "Reflects on what they learned",
      "Shows collaboration and emotional awareness",
      "Structured: situation → action → outcome → lesson",
    ],
    approach:
      "Choose a real example with genuine friction, not a humble-brag. Briefly set the scene, then focus on what YOU did and why. Be honest about the tension and how you navigated it. End on a specific, genuine lesson, ideally one that connects to working in clinical teams. A light structure (situation, action, result, reflection) keeps it from rambling.",
    mistakes: [
      "A fake-perfect example with no real conflict",
      "Blaming everyone else",
      "Describing the team but not your role",
      "No reflection or lesson at the end",
    ],
  },
  values: {
    type: "Ethical reasoning", prep: 60, response: 240,
    prompt:
      "Some people argue that patients whose illnesses are linked to their own choices (for example, continuing to smoke) should be lower priority for scarce treatments. What do you think about this view?",
    followUps: [
      "Who would be affected if we adopted this?",
      "Where exactly would you draw the line?",
      "Does personal responsibility matter at all in healthcare?",
    ],
    scoring: [
      "Explores both sides fairly before concluding",
      "Weighs fairness, non-judgement and practicality",
      "Recognises the complexity. What even counts as a “choice”?",
      "Builds a structured argument",
      "Avoids a knee-jerk verdict",
      "Reflects medical values: care regardless of background",
    ],
    approach:
      "Don't pick a side in the first sentence. Steelman both: the limited-resources/fairness argument, and the non-judgement/equity argument. Complicate it: addiction, social and economic factors, and where you'd even draw the line. Then give a reasoned position, usually grounded in treating patients without moral judgement while acknowledging resource realities. Balanced reasoning scores far higher than a strong opinion.",
    mistakes: [
      "Picking a side immediately",
      "Moralising about the patients",
      "Ignoring how complex “choice” really is",
      "No structure, or refusing to engage the other view",
    ],
  },
  rural: {
    type: "Rural & Indigenous health", prep: 60, response: 240,
    prompt:
      "Australia has a significant shortage of doctors in rural, remote and Indigenous communities. Why do you think this is, and what might help address it?",
    followUps: [
      "What might stop a city-trained doctor working rurally?",
      "Why might rural-background students be more likely to return rurally?",
      "What's the risk of a purely “fly-in, fly-out” approach?",
    ],
    scoring: [
      "Aware of the issue and why it matters for health equity",
      "Thinks about causes structurally (training, incentives, isolation, lifestyle)",
      "Addresses Indigenous health specifically and respectfully",
      "Balanced and non-tokenistic",
      "Offers reasoned ideas, not slogans",
      "Humble about the complexity",
    ],
    approach:
      "Show you know this is real and central to health equity. Reason about causes: where doctors train, incentives, professional isolation, family and lifestyle, and cultural safety for Indigenous patients. Offer evidence-grounded ideas (rural-background admissions, rural training pathways, community-led and culturally safe care) rather than slogans. Stay humble. You're a student, and it's genuinely complex. This is exactly why schools like JCU and Charles Darwin exist.",
    mistakes: [
      "Vague slogans with no mechanism",
      "Treating Indigenous health as an afterthought or tokenistically",
      "Assuming you can just “send doctors there”",
      "Overclaiming expertise; ignoring cultural safety",
    ],
  },
};
const ORDER = ["friend", "comfort", "motivation", "teamwork", "values", "rural"];

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.ceil(s % 60);
  return m > 0 ? `${m}:${String(r).padStart(2, "0")}` : `${r}s`;
}

/** The start of a scenario, cut at a word. */
function opening(prompt: string) {
  return prompt.length <= 100 ? prompt : `${prompt.slice(0, prompt.lastIndexOf(" ", 100)).replace(/[,.]$/, "")}…`;
}

function Clock({ frac, seconds, label }: { frac: number; seconds: number; label: string }) {
  return (
    <div className={`tl-clock${frac <= 0.2 ? " is-low" : ""}`} role="timer" aria-label={label}>
      <b>{fmt(seconds)}</b>
      <span><i style={{ width: `${frac * 100}%` }} /></span>
    </div>
  );
}

function Simulator() {
  const [screen, setScreen] = useState<"intro" | "menu" | "prep" | "response" | "debrief">("intro");
  const [key, setKey] = useState("friend");
  const [prepLeft, setPrepLeft] = useState(0);
  const [respLeft, setRespLeft] = useState(0);
  const [showFollow, setShowFollow] = useState(false);
  const [checked, setChecked] = useState<number[]>([]);

  const st = STATIONS[key];
  const box = useScreenTop(screen);

  function startStation(k: string) {
    setKey(k);
    setChecked([]);
    setShowFollow(false);
    setPrepLeft(STATIONS[k].prep);
    setScreen("prep");
  }
  function goRespond() {
    setRespLeft(st.response);
    setShowFollow(false);
    setScreen("response");
  }

  useEffect(() => {
    if (screen !== "prep") return;
    if (prepLeft <= 0) { goRespond(); return; }
    const id = setTimeout(() => setPrepLeft((t) => Math.max(0, Math.round((t - 0.1) * 10) / 10)), 100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, prepLeft]);

  useEffect(() => {
    if (screen !== "response") return;
    if (respLeft <= 0) { setScreen("debrief"); return; }
    const id = setTimeout(() => setRespLeft((t) => Math.max(0, Math.round((t - 0.1) * 10) / 10)), 100);
    return () => clearTimeout(id);
     
  }, [screen, respLeft]);

  function toggle(i: number) {
    setChecked((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
  }

  return (
    <div className="tl" ref={box} tabIndex={-1}>
      {screen !== "intro" && <h1 className="tt-sr">MMI simulator</h1>}

      {screen === "intro" && (
        <div className="tl-screen">
          <h1>Could you answer this out loud?</h1>
          <p className="tt-lead">A Multiple Mini Interview is a circuit of short stations. There is rarely one right answer. Assessors mark how you think and how you say it.</p>
          <ul className="tl-facts">
            <li><b>8</b>stations, in a typical interview</li>
            <li><b>2 min</b>to read the scenario</li>
            <li><b>5 to 6 min</b>to answer, with follow-up questions</li>
          </ul>
          <button type="button" className="tt-btn" onClick={() => setScreen("menu")}>Choose a station</button>
          <p className="tl-small">Ours are shorter: one minute to read, then a few minutes to speak. Nothing is recorded.</p>
        </div>
      )}

      {screen === "menu" && (
        <div className="tl-screen">
          <h2>Pick a station</h2>
          <div className="tl-cards">
            {ORDER.map((k) => {
              const s = STATIONS[k];
              return (
                <button type="button" className="tl-card" key={k} onClick={() => startStation(k)}>
                  <b>{s.type}</b>
                  {opening(s.prompt)}
                  <span>{fmt(s.prep)} to read, {fmt(s.response)} to answer</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {screen === "prep" && (
        <div className="tl-screen">
          <div className="tl-bar"><span className="tl-tag">Read and plan</span><span>{st.type}</span></div>
          <Clock frac={prepLeft / st.prep} seconds={prepLeft} label="Reading time left" />
          <p className="tl-box">{st.prompt}</p>
          <button type="button" className="tt-btn" onClick={goRespond}>I’m ready to answer</button>
        </div>
      )}

      {screen === "response" && (
        <div className="tl-screen">
          <div className="tl-bar"><span className="tl-tag">Answer out loud</span><span>{st.type}</span></div>
          <Clock frac={respLeft / st.response} seconds={respLeft} label="Speaking time left" />
          <p className="tl-box">{st.prompt}</p>
          <button type="button" className="tl-link" aria-expanded={showFollow} onClick={() => setShowFollow((v) => !v)}>{showFollow ? "Hide" : "Stuck? Show"} the follow-up questions</button>
          {showFollow && <ul className="tl-list">{st.followUps.map((f) => <li key={f}>{f}</li>)}</ul>}
          <button type="button" className="tt-btn" onClick={() => setScreen("debrief")}>Done. What do they mark?</button>
        </div>
      )}

      {screen === "debrief" && (
        <div className="tl-screen">
          <div className="tl-bar"><span className="tl-tag">{st.type}</span><span>{checked.length} of {st.scoring.length} covered</span></div>
          <div>
            <h2>What the assessors were marking</h2>
            <p className="tl-note" style={{ marginTop: 10 }}>Tick the ones you covered. Be honest. Nobody gets them all.</p>
          </div>
          <div className="tl-options">
            {st.scoring.map((s, i) => (
              <button type="button" key={s} aria-pressed={checked.includes(i)} className={`tl-option${checked.includes(i) ? " is-on" : ""}`} onClick={() => toggle(i)}><i aria-hidden="true">{checked.includes(i) ? "✓" : ""}</i>{s}</button>
            ))}
          </div>
          <div className="tl-box"><h3>A strong way through it</h3><p>{st.approach}</p></div>
          <div>
            <h3>Common mistakes</h3>
            <ul className="tl-list" style={{ marginTop: 14 }}>{st.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
          <div className="tt-actions">
            <button type="button" className="tt-btn" onClick={() => setScreen("menu")}>Try another station</button>
            <button type="button" className="tt-btn tt-btn-line" onClick={() => startStation(key)}>Redo this one</button>
          </div>
          <p className="tl-small">The best practice is out loud with a real person. Scenarios are our own, and formats differ between schools.</p>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ToolPage path="/resources/mmi-simulator" name="MMI simulator" closing={{ heading: "Practise with a real person", body: "We run mock interviews with honest feedback. Book a free call to talk about yours." }}>
      <Simulator />
    </ToolPage>
  );
}
