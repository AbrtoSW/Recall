"use client";

import { useState } from "react";
import { GraduationCap, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TutorNotice, TutorReview } from "@/lib/tutor";
import styles from "./problem.module.css";

type Payload = { code: string; language: string; notes: string };

export function TutorPanel({ slug, payload, disabled }: {
  slug: string;
  payload: Payload | null;
  disabled?: boolean;
}) {
  const [review, setReview] = useState<TutorReview | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [notice, setNotice] = useState<TutorNotice | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!(payload && (payload.code.trim() || payload.notes.trim()));

  async function ask() {
    if (!payload || pending || !ready) return;
    setPending(true);
    setError(null);
    setNotice(null);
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
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (!response.ok) throw new Error();
      setReview(result.review);
      setModel(result.model ?? "vmc/recall-tutor");
      setNotice(result.notice ?? null);
    } catch {
      setError("Couldn’t reach the tutor. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.panel} aria-label="Tutor">
      <div className={styles.row}>
        <h2><GraduationCap /> Tutor</h2>
        <Button variant="outline" size="sm" disabled={disabled || pending || !ready} onClick={ask}>
          {pending ? <LoaderCircle className={styles.spin} /> : <Sparkles />}
          {pending ? "Reviewing…" : review ? "Ask again" : "Ask tutor"}
        </Button>
      </div>
      <p>
        Rates your solution and notes against the interview pick and NeetCode reference.
        It stays quiet when little improvement is needed.
      </p>
      {!ready && <p className={styles.tutorHint}>Add code or notes first.</p>}
      {error && <div className={styles.alert} role="alert">{error}</div>}
      {notice && (
        <div className={styles.tutorNotice} role="status">
          <p>{notice.message}</p>
          {notice.href && (
            <a href={notice.href} target="_blank" rel="noopener noreferrer">
              Open AI Gateway dashboard
            </a>
          )}
        </div>
      )}
      {review && <TutorResult review={review} model={model} />}
    </section>
  );
}

function TutorResult({ review, model }: { review: TutorReview; model: string | null }) {
  return (
    <div className={styles.tutorResult} data-verdict={review.verdict}>
      <div className={styles.tutorScore}>
        <strong>{review.score}/10</strong>
        <span className={styles.tutorVerdict}>{label(review.verdict)}</span>
      </div>
      <p className={styles.tutorSummary}>{review.summary}</p>
      {!!review.strengths.length && (
        <div>
          <h3>What’s working</h3>
          <ul>{review.strengths.map(item => <li key={item}>{item}</li>)}</ul>
        </div>
      )}
      {review.verdict === "solid" || !review.improvements.length ? (
        <p className={styles.tutorQuiet}>No meaningful improvements versus the references.</p>
      ) : (
        <div>
          <h3>Where to improve</h3>
          <ul>{review.improvements.map(item => <li key={item}>{item}</li>)}</ul>
        </div>
      )}
      {review.notesFeedback && (
        <div>
          <h3>Notes</h3>
          <p>{review.notesFeedback}</p>
        </div>
      )}
      <div className={styles.tutorCompare}>
        <h3>Checked against</h3>
        <p><span>Interview pick</span> {review.comparedTo.interview}</p>
        {review.comparedTo.neetcode && (
          <p><span>NeetCode</span> {review.comparedTo.neetcode}</p>
        )}
        {model && model !== "vmc/recall-tutor" && (
          <p className={styles.tutorHint}>Offline comparative review ({model}).</p>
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
