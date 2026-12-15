"use client";

import { GraduationCap, LoaderCircle, Sparkles, X } from "lucide-react";
import { ComplexityText } from "@/components/complexity-text";
import { Button } from "@/components/ui/button";
import { prettyComplexityInText } from "@/lib/complexity";
import type { TutorNotice, TutorReview } from "@/lib/tutor";
import styles from "./problem.module.css";

type Payload = { code: string; language: string; notes: string };

export function TutorAskButton({ slug, payload, disabled, onStarted }: {
  slug: string;
  payload: Payload | null;
  disabled?: boolean;
  onStarted: (run: Promise<TutorAskResult>) => void;
}) {
  const ready = !!(payload && (payload.code.trim() || payload.notes.trim()));
  return (
    <Button
      variant="outline"
      size="sm"
      className={styles.tutorToggle}
      disabled={disabled || !ready}
      title={ready ? "Ask tutor about this solution" : "Add code or notes first"}
      onClick={() => {
        if (!payload || !ready) return;
        onStarted(askTutor(slug, payload));
      }}
    >
      <Sparkles /> Ask tutor
    </Button>
  );
}

export type TutorAskResult = {
  review?: TutorReview;
  model?: string | null;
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
      model?: string;
      notice?: TutorNotice;
    } | { error: string } = await response.json();
    if ("error" in result) return { error: result.error };
    if (!response.ok) return { error: "Couldn’t reach the tutor. Check your connection and try again." };
    return {
      review: result.review,
      model: result.model ?? "nvidia/nemotron-3.5-lightning-free",
      notice: result.notice ?? null,
    };
  } catch {
    return { error: "Couldn’t reach the tutor. Check your connection and try again." };
  }
}

export function TutorPanel({
  slug,
  payload,
  disabled,
  pending,
  review,
  model,
  notice,
  error,
  onClose,
  onAskAgain,
}: {
  slug: string;
  payload: Payload | null;
  disabled?: boolean;
  pending: boolean;
  review: TutorReview | null;
  model: string | null;
  notice: TutorNotice | null;
  error: string | null;
  onClose: () => void;
  onAskAgain: (run: Promise<TutorAskResult>) => void;
}) {
  const ready = !!(payload && (payload.code.trim() || payload.notes.trim()));

  return (
    <div className={styles.tutor} aria-label="Tutor">
      <div className={styles.row}>
        <h2><GraduationCap /> Tutor</h2>
        <div className={styles.actions}>
          {!pending && (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled || !ready}
              title={ready ? undefined : "Add code or notes first"}
              onClick={() => {
                if (!payload || !ready) return;
                onAskAgain(askTutor(slug, payload));
              }}
            >
              <Sparkles /> Ask again
            </Button>
          )}
          <Button variant="ghost" size="sm" aria-label="Close tutor" onClick={onClose}>
            <X />
          </Button>
        </div>
      </div>
      {pending && (
        <p className={styles.tutorHint} role="status">
          <LoaderCircle className={styles.spin} /> Reviewing…
        </p>
      )}
      {error && <div className={styles.alert} role="alert">{error}</div>}
      {notice && (
        <div className={styles.tutorNotice} role="status">
          <p>{notice.message}</p>
        </div>
      )}
      {review && !pending && <TutorResult review={review} model={model} />}
    </div>
  );
}

function TutorResult({ review, model }: { review: TutorReview; model: string | null }) {
  const { used } = review;
  return (
    <div className={styles.tutorResult} data-verdict={review.verdict}>
      <div className={styles.tutorScore}>
        <strong>{review.score}/10</strong>
        <span className={styles.tutorVerdict}>{label(review.verdict)}</span>
      </div>
      <div className={styles.tutorFlags} aria-label="Solution assessment">
        <span className={styles.tutorFlag} data-kind={review.solutionQuality}>
          {qualityLabel(review.solutionQuality)}
        </span>
        <span className={styles.tutorFlag} data-focus={review.focusInterview ? "yes" : "no"}>
          {review.focusInterview ? "Focus interview pick" : "Interview pick covered"}
        </span>
      </div>

      <div className={styles.tutorUsed} aria-label="Your attempt">
        <h3>Your attempt</h3>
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
      {review.verdict === "solid" || !review.improvements.length ? (
        <p className={styles.tutorQuiet}>No gaps vs interview pick.</p>
      ) : (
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
        {model && model.startsWith("offline") && (
          <p className={styles.tutorHint}>Offline review ({model}).</p>
        )}
      </div>
    </div>
  );
}

function label(verdict: TutorReview["verdict"]) {
  if (verdict === "solid") return "Solid";
  if (verdict === "minor_gaps") return "Minor gaps";
  return "Needs work";
}

function qualityLabel(quality: TutorReview["solutionQuality"]) {
  if (quality === "good") return "Good solution";
  if (quality === "okay") return "Okay solution";
  return "Weak solution";
}
