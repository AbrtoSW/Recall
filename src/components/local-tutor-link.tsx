"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { ChatGPTTutor, type Submission, type ReviewProps } from "./chatgpt-tutor";
import styles from "./problem.module.css";

const hosted = "https://recall-leetcode.vercel.app";
const local = "http://127.0.0.1:3000";

export function LocalTutorLink({ slug, language, code, previous, onReview }: ReviewProps) {
  const [message, setMessage] = useState("");
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  function open() {
    stop.current();
    const tab = window.open(local + "/local-tutor", "_blank");
    if (!tab) return setMessage("Allow pop-ups for Recall and try again.");
    setMessage("Opening the local tutor…");
    const timeout = window.setTimeout(() => {
      stop.current();
      setMessage("Couldn’t reach Recall on this PC. Start the local app on port 3000 and try again.");
    }, 15000);
    let sent = false;
    function ready(event: MessageEvent) {
      if (event.source !== tab || event.origin !== local) return;
      if (sent && event.data?.type === "recall-feedback" && typeof event.data.text === "string") {
        onReview?.({ slug, language, code, text: event.data.text });
        setMessage("");
        return;
      }
      if (sent || event.data !== "recall-tutor-ready") return;
      sent = true;
      window.clearTimeout(timeout);
      tab?.postMessage({ type: "recall-submission", slug, language, code }, local);
      setMessage("Continue in the local tutor window to review this submission.");
    }
    stop.current = () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", ready);
    };
    window.addEventListener("message", ready);
  }

  return <div className={styles.planTutor}>
    <strong>ChatGPT · GPT-6 Luna</strong>
    {previous && <div className={styles.planFeedback} role="status">{previous.text}</div>}
    <p>Open this solution in Recall on your Windows PC. Your subscription runs there. Only the problem ID, language and selected code go to the local window.</p>
    <Button disabled={!code.trim()} onClick={open}>Open in local tutor</Button>
    {message && <p role="status">{message}</p>}
    <p>Keep local Recall running on port 3000. For a score here, choose Offline.</p>
  </div>;
}

export function LocalTutorWindow() {
  const [submission, setSubmission] = useState<Submission>();
  useEffect(() => {
    const parent = window.opener;
    if (!parent) return;
    function receive(event: MessageEvent) {
      if (event.source !== parent || event.origin !== hosted || event.data?.type !== "recall-submission") return;
      const { code, slug, language } = event.data;
      if (typeof code !== "string" || !code.trim() || code.length > 100000 ||
          typeof slug !== "string" || !/^[a-z0-9-]{1,160}$/.test(slug) ||
          typeof language !== "string" || language.length > 64) return;
      window.removeEventListener("message", receive);
      setSubmission({ code, slug, language });
    }
    window.addEventListener("message", receive);
    parent.postMessage("recall-tutor-ready", hosted);
    return () => window.removeEventListener("message", receive);
  }, []);
  return <main className={styles.page}>
    <div className="mx-auto max-w-2xl p-6">
      <h1>Recall · Local tutor</h1>
      {submission ? <>
        <h2>{submission.slug} · {submission.language}</h2>
        <pre className="my-4 max-h-64 overflow-auto rounded-lg bg-white p-4">{submission.code}</pre>
        <ChatGPTTutor {...submission} onReview={item => window.opener?.postMessage({
          type: "recall-feedback", text: item.text,
        }, hosted)} />
      </> : <p>Open a saved solution on Recall and choose Ask tutor → ChatGPT → Open in local tutor.</p>}
    </div>
  </main>;
}
