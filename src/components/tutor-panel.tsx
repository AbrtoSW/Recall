"use client";

import { useEffect, useState } from "react";
import { Copy, GraduationCap, LoaderCircle, Sparkles, X } from "lucide-react";
import { ComplexityText } from "@/components/complexity-text";
import { Button } from "@/components/ui/button";
import { prettyComplexityInText } from "@/lib/complexity";
import type { TutorNotice, TutorReview } from "@/lib/tutor";
import { ChatGPTTutor, type Feedback } from "./chatgpt-tutor";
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

export function TutorPanel({ onApprove, returnNotice, localTutor, slug, payload, disabled, onClose, previous, onReview }: {
  onApprove?: () => void;
  returnNotice?: string;
  previous?: Feedback;
  onReview: (item: Feedback) => void;
  localTutor?: boolean;
  slug: string;
  payload: Payload | null;
  disabled?: boolean;
  onClose: () => void;
}) {
  const [plan, setPlan] = useState(!!localTutor && !!payload?.code.trim());
  const [offline, setOffline] = useState(false);
  const [limited, setLimited] = useState(false);
  const submission = { slug, language: payload?.language ?? "", code: payload?.code ?? "", previous, onReview };
  return (
    <div className={styles.tutor} aria-label="Tutor">
      <div className={styles.row}>
        <h2><GraduationCap /> Tutor</h2>
        <div className={styles.actions}>
          {localTutor && !limited && <><Button variant={plan ? "default" : "outline"} size="sm" aria-pressed={plan}
            disabled={!submission.code.trim()} onClick={() => setPlan(true)}>ChatGPT</Button>
          <Button variant={!plan ? "default" : "outline"} size="sm" aria-pressed={!plan}
            onClick={() => setPlan(false)}>Offline</Button></>}
          <Button variant="ghost" size="sm" aria-label="Close tutor" onClick={onClose}><X /></Button>
        </div>
      </div>
      {limited && <p role="status">ChatGPT limit reached. Using offline review.</p>}
      {returnNotice && <p role="status">{returnNotice}</p>}
      {onApprove && !returnNotice && !offline ? <div className={styles.planTutor}>
        <p>Development simulation · No ChatGPT connection or usage.</p>
        <div className={styles.actions}>
          <Button size="sm" disabled={disabled} onClick={onApprove}>Approve ChatGPT</Button>
          <Button size="sm" variant="outline" onClick={() => setOffline(true)}>Use offline</Button>
        </div>
      </div> : plan && localTutor && !limited ? <ChatGPTTutor {...submission} onLimit={() => setLimited(true)} />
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
    {result.chatPrompt && <details><summary className="cursor-pointer text-sm">Copy for ChatGPT</summary>
      <CopyPrompt key={result.chatPrompt} prompt={result.chatPrompt} /></details>}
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
    <div className={styles.tutorResult}>
      <div className={styles.row}>
        <strong>What you did</strong>
        <span>Offline · {review.score}/10</span>
      </div>
      <p className={styles.tutorSummary}>{prettyComplexityInText(review.summary)}</p>
      {review.evidence && <pre className="whitespace-pre-wrap break-all text-xs">{review.evidence}</pre>}
      {review.reasoning && <div><h3>How it compares</h3>
        <p>{prettyComplexityInText(review.reasoning)}</p></div>}
      <div className={styles.tutorUsed} aria-label="Your attempt">
        <h3>Estimated complexity</h3>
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

      <details className={styles.tutorCompare}>
        <summary className="cursor-pointer">Reference complexity</summary>
        <p className="complexityText">{prettyComplexityInText(review.comparedTo.interview)}</p>
        {review.comparedTo.neetcode && (
          <p className="complexityText">{prettyComplexityInText(review.comparedTo.neetcode)}</p>
        )}
      </details>
      <small>Score reflects approach similarity. Code wasn’t run.</small>
    </div>
  );
}
