"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, CodeXml,
  Eye, FileCode2, History, Layers, Pencil, Pin, Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TutorPanel } from "@/components/tutor-panel";
import type { Detail, Grade, Update } from "@/lib/types";
import type { CppExample } from "@/lib/cpp";
import styles from "./problem.module.css";

const CppReference = dynamic(() => import("./cpp-reference").then(m => m.CppReference), {
  loading: () => <p role="status">Loading C++23 solutions…</p>,
});

type Props = { problem: Detail; nextSlug: string | null; review: boolean; today: string; example?: CppExample };
type Draft = NonNullable<Update["solution"]>;
const emptyDraft: Draft = { code: "", language: "C++", notes: "" };
const grades = [
  { grade: 1, label: "Again", hint: "Forgot or needed help" },
  { grade: 2, label: "Hard", hint: "Solved alone with effort" },
  { grade: 3, label: "Good", hint: "Solved on my own" },
  { grade: 4, label: "Easy", hint: "Immediate recall" },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

function dueDate(day: string) {
  // An absolute midnight UTC would display as the previous day in New York.
  return dateFormat.format(new Date(`${day}T12:00:00Z`));
}

function Timestamp({ value }: { value: string }) {
  const date = new Date(value);
  return <time dateTime={value}>{dateFormat.format(date)} · {timeFormat.format(date)}</time>;
}

function Editor({ draft, change, disabled }: {
  draft: Draft; change: (value: Draft) => void; disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled} className={styles.editor}>
      <label>
        Language
        <Input placeholder="e.g. C++" value={draft.language}
          onChange={e => change({ ...draft, language: e.target.value })} />
      </label>
      <label>
        Code
        <Textarea placeholder="Paste your solution…" spellCheck={false} autoCapitalize="off"
          className={styles.source} value={draft.code}
          onChange={e => change({ ...draft, code: e.target.value })} />
      </label>
      <label>
        Notes
        <Textarea placeholder="Approach, complexity, or tricky cases…" value={draft.notes}
          onChange={e => change({ ...draft, notes: e.target.value })} />
      </label>
    </fieldset>
  );
}

function HistoryPanel({ problem, selected, disabled, choose }: {
  problem: Detail; selected?: string; disabled: boolean; choose: (id: string) => void;
}) {
  const { solutions, history, bestId } = problem;
  const numbers = new Map(solutions.map((s, i) => [s.id, solutions.length - i]));
  return (
    <aside className={styles.history}>
      <section className={styles.panel}>
        <h2><Layers /> Versions <span>{solutions.length}</span></h2>
        {!solutions.length && <p>Your saved solutions will appear here.</p>}
        <div className={styles.list}>
          {solutions.map(s => (
            <Button variant="ghost" key={s.id} className={styles.version}
              aria-pressed={selected === s.id} disabled={disabled} onClick={() => choose(s.id)}>
              <span>
                <strong>v{numbers.get(s.id)}</strong>
                {s.language && <span className={styles.language}>{s.language}</span>}
                {bestId === s.id && <span className={styles.best}><Pin /> Best</span>}
              </span>
              <Timestamp value={s.createdAt} />
            </Button>
          ))}
        </div>
      </section>
      <section className={styles.panel}>
        <h2><History /> Attempts <span>{history.length}</span></h2>
        {!history.length && <p>Rate an attempt to start your history.</p>}
        <ol className={styles.list}>
          {history.map(({ grade, createdAt, solutionId }, index) => (
            <li key={`${createdAt}-${index}`}>
              <div className={styles.row}>
                <strong className={styles.grade} data-grade={grade}>{grades[grade - 1].label}</strong>
                {solutionId && numbers.has(solutionId) && (
                  <Button variant="link" size="xs" disabled={disabled} onClick={() => choose(solutionId)}>
                    View v{numbers.get(solutionId)}
                  </Button>
                )}
              </div>
              <Timestamp value={createdAt} />
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}

export function ProblemView(props: Props) {
  return <Attempt key={`${props.problem.slug}:${props.review}`} {...props} />;
}

function Attempt({ problem, nextSlug, review, today, example }: Props) {
  const router = useRouter();
  const solutionPanel = useRef<HTMLElement>(null);
  const [data, setData] = useState(problem);
  const [revealed, setRevealed] = useState(!review && problem.solutions.length > 0);
  const [showExample, setShowExample] = useState(review || !problem.solutions.length);
  const [selected, setSelected] = useState<string | null>(problem.bestId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [rated, setRated] = useState<Grade | null>(null);
  const [pending, setPending] = useState<Grade | "save" | "pin" | null>(null);
  const [error, setError] = useState<{ rating: boolean; message: string; stale?: boolean } | null>(null);
  const { slug, title, difficulty, topic, due, solutions, previews, bestId, revision } = data;
  const solution = solutions.find(s => s.id === selected) ?? solutions[0];
  const reference = showExample ? example : undefined;
  const pinned = solution && solution.id === bestId;
  const base = editing ? solution : emptyDraft;
  const changed = draft && (draft.code !== base.code || draft.language !== base.language || draft.notes !== base.notes);
  const saveDraft = changed && (draft.code.trim() || draft.notes.trim()) ? draft : undefined;
  const busy = pending !== null;

  function newSolution() {
    setShowExample(false);
    setEditing(false);
    setDraft(emptyDraft);
  }

  async function save(update: Omit<Update, "revision">) {
    if (busy) return;
    const rating = !!update.grade;
    setPending(update.grade ?? (update.solution ? "save" : "pin"));
    setError(null);
    try {
      const response = await fetch(`/api/problems/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problem: { slug, title, difficulty, topic }, update: { revision, ...update } }),
      });
      const result: Detail | { error: string } = await response.json();
      if ("error" in result) {
        setError({ rating, message: result.error, stale: response.status === 409 });
        return;
      }
      if (!response.ok) throw new Error();
      setData(result);
      if (update.solution) {
        setSelected(result.solutions[0].id);
        setShowExample(false);
      }
      if (update.grade) setRated(update.grade);
      setDraft(null);
      router.refresh();
    } catch {
      setError({ rating, message: "Couldn’t confirm the save. Check your connection and try again." });
    } finally {
      setPending(null);
    }
  }

  const alert = error && (
    <div className={styles.alert} role="alert">
      {error.message}
      {error.stale && <Button variant="link" onClick={() => window.location.reload()}>Reload problem</Button>}
    </div>
  );
  const openProblem = (
    <Button className={styles.action} variant={revealed ? "outline" : "default"} nativeButton={false}
      render={<a href={`https://leetcode.com/problems/${slug}/`} target="_blank" rel="noopener noreferrer" />}>
      Open on LeetCode <ArrowUpRight />
    </Button>
  );

  return (
    <div className={styles.page}>
      <Link className={styles.back} href={review ? "/" : "/roadmap"}>
        <ArrowLeft size={16} /> {review ? "Today" : "Roadmap"}
      </Link>
      <header className={styles.row}>
        <div>
          <h1>{title}</h1>
          <div className={styles.meta}>
            <span className={styles.badge} data-difficulty={difficulty}>{difficulty}</span>
            {revealed && topic && <span>{topic}</span>}
            {due && (
              <span>
                <CalendarDays size={15} />
                {due < today ? "Overdue since" : "Due"} {dueDate(due)}
              </span>
            )}
          </div>
        </div>
        {revealed && openProblem}
      </header>

      {!revealed ? (
        <section className={`${styles.panel} ${styles.intro}`}>
          <div className={styles.symbol}><CodeXml size={31} strokeWidth={1.8} /></div>
          <h2>Solve from memory</h2>
          <p>Try the problem on LeetCode, then come back to {example ? "compare C++23 solutions" : solutions.length ? "compare solutions" : "save your solution"} and rate your attempt.</p>
          <div className={styles.actions}>
            {openProblem}
            <Button variant="outline" className={styles.action} onClick={() => setRevealed(true)}>
              <Eye /> {example || solutions.length ? "Reveal solution" : "Reveal & rate"}
            </Button>
          </div>
        </section>
      ) : (
        <div className={styles.layout}>
          <div className={styles.main}>
            <section className={styles.panel} ref={solutionPanel} tabIndex={-1} aria-label="Solution">
              {example && <div className={styles.switcher} role="group" aria-label="Solution view">
                <Button variant="ghost" aria-pressed={!!reference} onClick={() => setShowExample(true)}>
                  <CodeXml /> C++23 examples
                </Button>
                <Button variant="ghost" aria-pressed={!reference}
                  onClick={() => !solution && !draft ? newSolution() : setShowExample(false)}>
                  <FileCode2 /> {draft ? "My draft" : solution ? "My solution" : "Add solution"}
                </Button>
              </div>}
              {reference ? <CppReference example={reference} title={title} /> : <>
              <div className={styles.row}>
                <h2><FileCode2 /> {draft ? (editing ? "Edit solution" : "New solution") : "Solution"}</h2>
                {!draft && (
                  <div className={styles.actions}>
                    {solution && (
                      <Button variant="ghost" disabled={busy} onClick={() => {
                        setEditing(true);
                        setDraft({ code: solution.code, language: solution.language, notes: solution.notes });
                      }}><Pencil /> Edit</Button>
                    )}
                    <Button variant="outline" disabled={busy} onClick={newSolution}>
                      <Plus /> {solution ? "New" : "Add solution"}
                    </Button>
                  </div>
                )}
              </div>
              {draft ? (
                <>
                  <Editor draft={draft} change={setDraft} disabled={busy} />
                  <div className={styles.row}>
                    <p>Saving a version won’t change your schedule.</p>
                    <div className={styles.actions}>
                      <Button variant="ghost" disabled={busy} onClick={() => {
                        setDraft(null);
                        if (!solution) setShowExample(true);
                      }}>Cancel</Button>
                      <Button disabled={busy || !saveDraft} onClick={() => save({ solution: saveDraft })}>
                        {pending === "save" ? "Saving…" : "Save version"}
                      </Button>
                    </div>
                  </div>
                </>
              ) : solution ? (
                <>
                  <div className={`${styles.row} ${styles.detail}`}>
                    <span>Version {solutions.length - solutions.indexOf(solution)} {solution.language && `· ${solution.language}`}</span>
                    <Button variant="ghost" size="sm" disabled={busy} aria-pressed={pinned}
                      className={pinned ? styles.best : undefined}
                      onClick={() => save({ bestId: pinned ? null : solution.id })}>
                      <Pin /> {pending === "pin" ? "Saving…" : pinned ? "Unpin best" : "Pin as best"}
                    </Button>
                  </div>
                  {solution.code && <pre tabIndex={0}><code>{solution.code}</code></pre>}
                  {solution.notes && <div className={styles.notes}><h3>Notes</h3>{solution.notes}</div>}
                </>
              ) : <p>No saved solution yet. Add code or notes now, or just rate your attempt.</p>}
              </>}
              {!error?.rating && alert}
            </section>

            <TutorPanel
              slug={slug}
              disabled={busy}
              payload={draft ?? (solution ? {
                code: solution.code,
                language: solution.language,
                notes: solution.notes,
              } : null)}
            />

            <section className={styles.panel}>
              {rated && due ? (
                <div className={styles.finished} role="status">
                  <h2><CheckCircle2 /> Rated {grades[rated - 1].label}</h2>
                  <p>Next review: {dueDate(due)}</p>
                  <div className={styles.actions}>
                    <Button nativeButton={false} variant={review && nextSlug ? "outline" : "default"} render={<Link href="/" />}>Back to Today</Button>
                    {review && nextSlug && (
                      <Button nativeButton={false} render={<Link href={`/problems/${nextSlug}?review=1`} />}>
                        Next review <ArrowRight />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <h2>Rate your attempt</h2>
                  <p>{saveDraft ? "Rating will also save your new version." : "Choose a rating to schedule your next review."}</p>
                  <div className={styles.ratings}>
                    {grades.map(({ grade, label, hint }) => (
                      <Button variant="outline" key={grade} disabled={busy || !!(changed && !saveDraft)}
                        onClick={() => save(saveDraft ? { grade, solution: saveDraft } : { grade, solutionId: reference ? undefined : solution?.id })}>
                        <strong className={styles.grade} data-grade={grade}>{label}</strong>
                        <span>{hint}</span>
                        <time dateTime={previews[grade]}>
                          <span>Next review</span>
                          {pending === grade ? "Saving…" : dueDate(previews[grade])}
                        </time>
                      </Button>
                    ))}
                  </div>
                  {changed && !saveDraft && <p>Add code or notes, or cancel your edit to rate without saving.</p>}
                  {error?.rating && alert}
                </>
              )}
            </section>
          </div>
          <HistoryPanel problem={data} selected={reference ? undefined : solution?.id} disabled={busy || !!draft} choose={id => {
            setShowExample(false);
            setSelected(id);
            solutionPanel.current?.focus({ preventScroll: true });
            solutionPanel.current?.scrollIntoView({ block: "nearest" });
          }} />
        </div>
      )}
    </div>
  );
}
