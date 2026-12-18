import { useState } from "react";
import {
  Monitor,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { lessons } from "./lessons";
import "./awareness.css";

const empty = { decisions: 0, safe: 0, completed: 0 };
const start = { step: 0, prompt: "", feedback: "", correct: false, score: 0 };
export function Awareness() {
  const [topic, pick] = useState(0),
    [phone, preview] = useState(false),
    [stats, record] = useState(empty),
    [turn, move] = useState(start);
  const lesson = lessons[topic],
    first = turn.step === 0,
    done = turn.step === 2;
  const stage = first ? lesson.first : lesson.second;
  const actions = ["safe", "risky"] as const;
  const order = (topic + turn.step) % 2 ? [...actions].reverse() : actions;
  function open(index: number) {
    pick(index);
    move(start);
  }
  function choose(key: (typeof actions)[number]) {
    if (turn.feedback || done) return;
    const correct = key === "safe";
    move({
      ...turn,
      feedback: stage[key][1],
      correct,
      score: turn.score + Number(correct),
    });
    record({
      decisions: stats.decisions + 1,
      safe: stats.safe + Number(correct),
      completed: stats.completed + Number(!first),
    });
  }
  function advance() {
    if (first)
      move({
        ...start,
        step: 1,
        score: turn.score,
        prompt: lesson.follow[turn.correct ? 0 : 1],
      });
    else move({ ...start, step: 2, score: turn.score });
  }
  return (
    <div className="training">
      <section className="panel training-top row wrap">
        <div>
          <h2>Social engineering awareness</h2>
          <small>12 fictional lessons · Two decisions each · No sign-in</small>
        </div>
        <div className="source" role="group" aria-label="Preview width">
          <button
            id="desktop-preview"
            aria-pressed={!phone}
            onClick={() => preview(false)}
          >
            <Monitor />
            Desktop
          </button>
          <button
            id="phone-preview"
            aria-pressed={phone}
            onClick={() => preview(true)}
          >
            <Smartphone />
            Phone
          </button>
        </div>
      </section>
      <div className="training-layout">
        <div>
          <section
            className={"panel lesson" + (phone ? " phone" : "")}
            aria-label="Training preview"
          >
            <div className="row">
              <em>Lesson {String(topic + 1).padStart(2, "0")}</em>
              <small>
                {done ? "Complete" : "Decision " + (turn.step + 1) + " / 2"}
              </small>
            </div>
            <h2>{lesson.title}</h2>
            {done ? (
              <div role="status" id="summary">
                <ShieldCheck />
                <h3>{turn.score} of 2 safe choices</h3>
                <p>
                  {turn.score === 2
                    ? "You recognized both warning signs."
                    : "Review the safer steps below, then try this lesson again."}
                </p>
                <ol>
                  <li>{lesson.first.safe[0]}</li>
                  <li>{lesson.second.safe[0]}</li>
                </ol>
                <div className="flex wrap">
                  <button id="retry" onClick={() => open(topic)}>
                    Try again
                  </button>
                  <button
                    className="primary"
                    id="next-topic"
                    onClick={() => open((topic + 1) % lessons.length)}
                  >
                    {topic === 11 ? "First lesson" : "Next lesson"}
                    <ArrowRight />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="scene">{first ? lesson.scene : turn.prompt}</p>
                {turn.feedback ? (
                  <div role="status" className="explanation">
                    <strong className="flex">
                      {turn.correct ? (
                        <>
                          <CheckCircle2 />
                          Safe choice
                        </>
                      ) : (
                        <>
                          <AlertTriangle />
                          Risky choice
                        </>
                      )}
                    </strong>
                    <p>{turn.feedback}</p>
                    {!turn.correct && (
                      <p>
                        <b>Safer action</b> · {stage.safe[0]}
                      </p>
                    )}
                    <button id="advance" className="primary" onClick={advance}>
                      {first ? "Next decision" : "View result"}
                      <ArrowRight />
                    </button>
                  </div>
                ) : (
                  <>
                    <h3>What would you do?</h3>
                    {order.map((key, i) => (
                      <button
                        className="decision"
                        key={key}
                        onClick={() => choose(key)}
                      >
                        <em>{i ? "B" : "A"}</em>
                        {stage[key][0]}
                      </button>
                    ))}
                  </>
                )}
              </>
            )}
          </section>
          <section className="panel totals">
            <div className="row">
              <h2>Session totals</h2>
              <button
                id="training-reset"
                onClick={() => {
                  record(empty);
                  open(0);
                }}
              >
                <RotateCcw />
                Reset
              </button>
            </div>
            <div className="tally">
              {[
                ["Finished", stats.completed],
                ["Decisions", stats.decisions],
                ["Safe", stats.safe],
                ["Risky", stats.decisions - stats.safe],
              ].map(([label, n]) => (
                <div key={label}>
                  <strong>{n}</strong>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <small>
              Counts include retries. Leaving this page clears the session.
            </small>
          </section>
        </div>
        <section className="panel topics">
          <h2>Lesson library</h2>
          {lessons.map((l, i) => (
            <button
              key={l.title}
              data-topic={i}
              aria-current={topic === i ? "step" : undefined}
              onClick={() => open(i)}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {l.title}
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
