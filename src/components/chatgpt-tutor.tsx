"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { PlanRequest, PlanStatus } from "@/lib/chatgpt-plan";
import { Button } from "./ui/button";
import styles from "./problem.module.css";

const usage = <a className="underline" href="https://chatgpt.com/settings/usage"
  target="_blank" rel="noopener noreferrer">Manage usage</a>;

export type Submission = { slug: string; language: string; code: string };
export type Feedback = Submission & { text: string };
export type ReviewProps = Submission & { previous?: Feedback; onReview?: (item: Feedback) => void };
type Result = PlanStatus | { feedback: string } | { error: string } | { limited: true };

export function ChatGPTTutor({ slug, code, language, previous, onReview, onLimit }: ReviewProps & { onLimit: () => void }) {
  const [account, setAccount] = useState<PlanStatus>();
  const [pending, setPending] = useState<PlanRequest["action"] | null>("status");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<Feedback | undefined>(previous);
  const request = useRef<AbortController | null>(null);
  const welcome = useRef<HTMLDialogElement>(null);

  async function run(input: PlanRequest) {
    const controller = new AbortController();
    request.current = controller;
    setPending(input.action);
    setError("");
    if (input.action === "disconnect") setReview(undefined);
    if (input.action !== "review") setConfirmed(false);
    try {
      const send = async (body: PlanRequest): Promise<Result | { connecting: true }> => (await fetch("/api/chatgpt", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: controller.signal,
      })).json();
      let result = await send(input);
      while ("connecting" in result && !controller.signal.aborted) {
        setPending("connect");
        await new Promise(resolve => window.setTimeout(resolve, 1500));
        if (controller.signal.aborted) return;
        result = await send({ action: "status" });
      }
      if (controller.signal.aborted || "connecting" in result) return;
      if ("limited" in result) {
        onLimit();
      } else if ("error" in result) {
        setError(result.error);
      } else if ("feedback" in result) {
        if (input.action === "review") {
          const item = { code: input.code, language: input.language, slug: input.slug, text: result.feedback };
          setReview(item);
          onReview?.(item);
        }
      } else {
        setAccount(result);
        if (result.profile && !localStorage.getItem("recall-plan-welcome")) welcome.current?.showModal();
      }
    } catch {
      if (!controller.signal.aborted) setError("Couldn’t reach the local Windows tutor. Check your connection.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(null);
      }
    }
  }

  const checkStatus = useEffectEvent(() => void run({ action: "status" }));
  useEffect(() => {
    // Defer until mount settles so Strict Mode doesn't start two model lookups.
    const load = window.setTimeout(() => checkStatus(), 0);
    return () => {
      window.clearTimeout(load);
      request.current?.abort();
    };
  }, []);

  const busy = pending !== null;
  const profile = account?.profile;
  return <div className={styles.planTutor}>
    <dialog ref={welcome} className={styles.planWelcome}
      onClose={() => localStorage.setItem("recall-plan-welcome", "seen")}>
      <h3>You’re using your ChatGPT plan</h3>
      <p>Reviews share your ChatGPT allowance. Keep app credit use off to stop at your limit. {usage}</p>
      <Button size="sm" onClick={() => welcome.current?.close()}>Got it</Button>
    </dialog>
    <div className={styles.row}>
      <strong>{profile ? "Using ChatGPT plan · GPT-6 Luna" : "ChatGPT feedback"}</strong>
      {usage}
    </div>
    {pending && <p role="status">{pending === "connect" ? "Complete sign-in in your browser…"
      : pending === "review" ? "Reviewing your code…" : pending === "disconnect" ? "Disconnecting…" : "Checking connection…"}</p>}
    {error && <p role="alert">{error}</p>}
    {account?.message && <p>{account.message}</p>}
    {!profile && !busy && <>
      <p>Connect your personal ChatGPT plan on this PC. No API key is needed. Signing in sends no code.</p>
      <Button variant="outline" onClick={() => run({ action: "connect" })}>Continue with ChatGPT</Button>
    </>}
    {profile && account.available && <>
      <label className={styles.planCheck}>
        <input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />
        I checked ChatGPT settings. App credit use is off or Recall’s limit is below 100%.
      </label>
      <p>{code.trim() ? "Sends only this problem’s identifier, language and code to OpenAI."
        : "Add your solution code to get feedback."}</p>
      <Button disabled={busy || !confirmed || !code.trim()} onClick={() => run({
        action: "review", profile, includedOnlyConfirmed: true, slug, language, code,
      })}>Review with ChatGPT</Button>
    </>}
    {review && (review.code === code && review.language === language && review.slug === slug
      ? <div className={styles.planFeedback} role="status">{review.text}</div>
      : <p>Your solution changed. Request a new review to check it.</p>)}
    <div className={styles.actions}>
      {(pending === "connect" || pending === "review") &&
        <Button variant="outline" size="sm" onClick={() => {
          request.current?.abort();
          if (pending === "connect") void run({ action: "cancel" });
        }}>Cancel</Button>}
      {!busy && (error || account?.message) &&
        <Button size="sm" variant="outline" onClick={() => run({ action: "status" })}>Refresh connection</Button>}
      {!busy && (account?.connected || error) &&
        <Button size="sm" variant="ghost" onClick={() => run({ action: "disconnect" })}>Disconnect</Button>}
    </div>
  </div>;
}
