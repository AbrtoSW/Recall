"use client";

import { useEffect, useState } from "react";
import { Copy, GraduationCap, LoaderCircle, Sparkles, X } from "lucide-react";
import { ComplexityText } from "@/components/complexity-text";
import { Button } from "@/components/ui/button";
import { prettyComplexityInText } from "@/lib/complexity";
import type { TutorNotice, TutorReview } from "@/lib/tutor";
import { ChatGPTTutor, type Feedback } from "./chatgpt-tutor";
import { LocalTutorLink } from "./local-tutor-link";
import styles from "./problem.module.css";

type Payload = { code: string; language: string; notes: string };

export function TutorAskButton({ payload, disabled, onOpen }: {
  payload: Payload | null;
  disabled?: boolean;
  onOpen: () => void;
}) {
  const ready = !!(payload && (payload.code.trim() || payload.notes.trim()));
  return (
    <Button
      variant="outline"
      size="sm"
      className={styles.tutorToggle}
      disabled={disabled || !ready}
      title={ready ? "Ask tutor about this solution" : "Add code or notes first"}
      onClick={onOpen}
    >
      <Sparkles /> Ask tutor
    </Button>
  );
}

export type TutorAskResult = {
  chatPrompt?: string;
  review?: TutorReview;
  notice?: TutorNotice | null;
  error?: string;
};

async function askTutor(slug: string, payload: Payload): Promise<TutorAskResult> {
  try {
    const response = await fetch(`/api/problems/${slug}/tutor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result: {
      review: TutorReview;
      chatPrompt: string;
      notice?: TutorNotice;
    } | { error: string } = await response.json();
    if ("error" in result) return { error: result.error };
    if (!response.ok) return { error: "Couldn’t reach the tutor. Check your connection and try again." };
    return {
      review: result.review,
      chatPrompt: result.chatPrompt,
      notice: result.notice ?? null,
    };
  } catch {
    return { error: "Couldn’t reach the tutor. Check your connection and try again." };
  }
}

export function TutorPanel({ localTutor, slug, payload, disabled, onClose, previous, onReview }: {
  previous?: Feedback;
  onReview: (item: Feedback) => void;
  localTutor?: boolean;
  slug: string;
  payload: Payload | null;
  disabled?: boolean;
  onClose: () => void;
}) {
  const [plan, setPlan] = useState(!!payload?.code.trim());
  const submission = { slug, language: payload?.language ?? "", code: payload?.code ?? "", previous, onReview };
  return (
    <div className={styles.tutor} aria-label="Tutor">
      <div className={styles.row}>
        <h2><GraduationCap /> Tutor</h2>
        <div className={styles.actions}>
          <Button variant={plan ? "default" : "outline"} size="sm" aria-pressed={plan}
            disabled={!submission.code.trim()} onClick={() => setPlan(true)}>ChatGPT</Button>
          <Button variant={!plan ? "default" : "outline"} size="sm" aria-pressed={!plan}
            onClick={() => setPlan(false)}>Offline</Button>
          <Button variant="ghost" size="sm" aria-label="Close tutor" onClick={onClose}><X /></Button>
        </div>
      </div>
      {plan ? localTutor ? <ChatGPTTutor {...submission} /> : <LocalTutorLink {...submission} />
        : payload && <OfflineTutor slug={slug} payload={payload} disabled={disabled} />}
    </div>
  );
}

function OfflineTutor({ slug, payload, disabled }: { slug: string; payload: Payload; disabled?: boolean }) {
  const [result, setResult] = useState<(TutorAskResult & { input: string })>();
  const [retry, setRetry] = useState(0);
  const input = JSON.stringify(payload);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      const response = await askTutor(slug, JSON.parse(input));
      if (active) setResult({ ...response, input });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [slug, input, retry]);
  if (!payload.code.trim() && !payload.notes.trim()) return <p>Add code or notes to review.</p>;
  if (!result || result.input !== input) return <p className={styles.tutorHint} role="status">
    <LoaderCircle className={styles.spin} /> Comparing…</p>;
  if (result.error) return <div role="alert">{result.error}
    <Button variant="link" disabled={disabled} onClick={() => setRetry(retry + 1)}>Retry</Button></div>;
  return <>
    {result.review && <TutorResult review={result.review} />}
    {result.notice && <p className={styles.tutorNotice}>{result.notice.message}</p>}
    {result.chatPrompt && <CopyPrompt key={result.chatPrompt} prompt={result.chatPrompt} />}
  </>;
}

function CopyPrompt({ prompt }: { prompt: string }) {
  const [state, setState] = useState<"ready" | "copied" | "manual">("ready");
  return <div className={styles.copyPrompt}>
    <Button variant="outline" size="sm" onClick={async () => {
      try {
        await navigator.clipboard.writeText(prompt);
        setState("copied");
      } catch {
        setState("manual");
      }
    }}><Copy />{state === "copied" ? "Copied" : "Copy for ChatGPT"}</Button>
    <p>Copies the reviewed submission, notes and references. Paste in <a className="underline" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT</a> for a second opinion.</p>
    {state === "manual" && <textarea readOnly aria-label="Prompt to copy" value={prompt} onFocus={event => event.target.select()} />}
  </div>;
}

function TutorResult({ review }: { review: TutorReview }) {
  const { used } = review;

  return (
    <div className={styles.tutorResult} data-verdict={review.verdict}>
      <div className={styles.row}>
        <strong>Offline estimate · {review.score}/10</strong>
        <span>{{ solid: "Solid", minor_gaps: "Minor gaps", needs_work: "Needs work" }[review.verdict]}</span>
      </div>
      <div className={styles.tutorUsed} aria-label="Your attempt">
        <h3>Estimated approach</h3>
        <dl className={styles.tutorMeta}>
          <div>
            <dt>Approach</dt>
            <dd>{used.approach}</dd>
          </div>
          <div>
            <dt>Pattern</dt>
            <dd>{used.pattern}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd><ComplexityText value={used.time} /></dd>
          </div>
          <div>
            <dt>Space</dt>
            <dd><ComplexityText value={used.space} /></dd>
          </div>
        </dl>
      </div>

      <p className={styles.tutorSummary}>{prettyComplexityInText(review.summary)}</p>

      {!!review.strengths.length && (
        <div>
          <h3>Working</h3>
          <ul>{review.strengths.map(item => <li key={item}>{prettyComplexityInText(item)}</li>)}</ul>
        </div>
      )}
      {!!review.improvements.length && (
        <div>
          <h3>Improve</h3>
          <ul>{review.improvements.map(item => <li key={item}>{prettyComplexityInText(item)}</li>)}</ul>
        </div>
      )}
      {review.notesFeedback && (
        <p className={styles.tutorNotesLine}><span>Notes</span> {prettyComplexityInText(review.notesFeedback)}</p>
      )}
      <div className={styles.tutorCompare}>
        <h3>Vs references</h3>
        <p className="complexityText">{prettyComplexityInText(review.comparedTo.interview)}</p>
        {review.comparedTo.neetcode && (
          <p className="complexityText">{prettyComplexityInText(review.comparedTo.neetcode)}</p>
        )}
      </div>
    </div>
  );
}
