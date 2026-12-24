"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { catalog, problemSlug } from "@/lib/catalog";
import { copiedSubmission, latestAccepted } from "@/lib/submission";
import { acceptedLink } from "@/lib/submission-links";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export function SubmissionImport({ transfer }: { transfer?: { slug: string; text: string } | null }) {
  const [url, setUrl] = useState(transfer ? "https://leetcode.com/problems/" + transfer.slug + "/" : "");
  const slug = problemSlug(url);
  const problem = catalog.find(p => p.slug === slug);
  return <section className="panel new-problem p-5" aria-label="Import LeetCode">
    {transfer === null && <p role="alert">Transfer expired. Select the submission and send it again.</p>}
    <label>LeetCode problem or submission URL
      <Input type="url" placeholder="https://leetcode.com/problems/min-stack/" value={url}
        onChange={e => setUrl(e.target.value)} />
    </label>
    {url && !problem && <p role="alert">Use a LeetCode problem link from the NeetCode 150 roadmap.</p>}
    {problem && <ImportForm key={problem.slug} slug={problem.slug} title={problem.title}
      selection={transfer && transfer.slug === problem.slug ? transfer.text : undefined} />}
  </section>;
}

function ImportForm({ slug, title, selection }: { slug: string; title: string; selection?: string }) {
  const router = useRouter();
  const [initial] = useState(() => selection ? copiedSubmission(selection) : undefined);
  const [code, setCode] = useState(initial?.code ?? "");
  const [language, setLanguage] = useState(initial?.language ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [message, setMessage] = useState(!selection ? "" : initial
    ? "Check the imported solution and choose your rating."
    : "No single accepted result detected. Select from Accepted through the last line of code.");
  const [busy, setBusy] = useState(false);
  const [grade, setGrade] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [link, setLink] = useState("");

  function extract(text: string, html: string) {
    const target = acceptedLink(html, slug);
    setLink(target ?? "");
    if (target) {
      setMessage("First Accepted link in the copied list. Check that the list was sorted newest first.");
      return;
    }
    let match;
    try {
      match = latestAccepted(JSON.parse(text), slug);
    } catch {
      match = copiedSubmission(text);
    }
    if (!match) {
      setMessage("No matching Accepted record found. Check the copied details or fill in the fields below.");
      return;
    }
    setAccepted(false);
    setGrade(0);
    setCode(match.code);
    setLanguage(match?.language ?? "");
    setDate(match?.date ?? "");
    setMessage(!match.code ? "Found the submission details. Paste the source code below."
      : "Check the extracted date, language and code before saving.");
  }

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/problems/import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, date, language, code, grade, accepted }),
      });
      if (!res.ok) {
        setMessage((await res.json()).error);
        return;
      }
      router.push("/problems/" + slug);
      router.refresh();
    } catch {
      setMessage("Couldn’t confirm the import. Check History before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return <fieldset className="new-problem min-w-0" disabled={busy}>
    <p><strong>{title}</strong> · <a className="underline" target="_blank" rel="noopener noreferrer"
      href={"https://leetcode.com/problems/" + slug + "/submissions/"}>Open submissions ↗</a></p>
    {!initial && <><p className="text-sm">Paste the newest-first submissions list to find the first Accepted link. Then paste the accepted result’s details here, or paste a JSON list with code to select the latest accepted match automatically.</p>
    <Textarea aria-label="Paste submission details" placeholder="Paste submissions, result details or JSON" value="" onChange={() => {}}
      onPaste={e => { e.preventDefault(); extract(e.clipboardData.getData("text/plain"), e.clipboardData.getData("text/html")); }} />
    {link && <a className="underline" href={link} target="_blank" rel="noopener noreferrer">Open accepted result ↗</a>}</>}
    {message && <p role="status">{message}</p>}
    {initial && (!date || !language || !code.trim()) && <p role="alert">Missing {[
      !date && "date", !language && "language", !code.trim() && "code",
    ].filter(Boolean).join(", ")}. Fill in the missing fields below.</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Submitted on (New York)<Input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <label>Language<Input value={language} maxLength={64} placeholder="C++" onChange={e => setLanguage(e.target.value)} /></label>
    </div>
    <label>Solution<Textarea className="font-mono max-h-96" value={code} maxLength={100000}
      placeholder="Paste your code here if needed" onChange={e => setCode(e.target.value)} /></label>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Recall rating">
      {["Again", "Hard", "Good", "Easy"].map((label, i) =>
        <Button key={label} variant={grade === i + 1 ? "default" : "outline"} aria-pressed={grade === i + 1}
          onClick={() => setGrade(i + 1)}>{label}</Button>)}
    </div>
    <label className="!flex items-center gap-2 text-sm"><input type="checkbox" checked={accepted}
      onChange={e => setAccepted(e.target.checked)} />I verified this accepted solution for {title}.</label>
    <Button disabled={!accepted || !grade || !date || !language.trim() || !code.trim() || busy} onClick={save}>
      {busy ? "Importing…" : "Save to History"}</Button>
  </fieldset>;
}
