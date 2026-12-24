"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, CodeXml,
  Clock3, Columns2, FileCode2, History, Pencil, Pin, Plus, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TutorAskButton, TutorPanel } from "@/components/tutor-panel";
import { rememberTutor, resumeTutor, type Simulation } from "@/lib/tutor-return";
import type { Feedback } from "@/components/chatgpt-tutor";
import type { Detail, Grade, ReviewMode, Update } from "@/lib/types";
import type { CppExample } from "@/lib/cpp";
import { aimMinutes, elapsedLabel, parseElapsed, timerPhase } from "@/lib/study";
import styles from "./problem.module.css";

const CppReference = dynamic(() => import("./cpp-reference").then(m => m.CppReference), {
  loading: () => <p className={styles.tabLoading} role="status">Loading C++23 solutions…</p>,
});
const ApproachCompare = dynamic(() => import("./cpp-reference").then(m => m.ApproachCompare), {
  loading: () => <p className={styles.tabLoading} role="status">Loading approach compare…</p>,
});

type Props = { problem: Detail; nextSlug: string | null; review: boolean; today: string; example?: CppExample; simulation?: Simulation; localTutor?: boolean };
type Draft = NonNullable<Update["solution"]>;
type View = "example" | "compare" | "mine";
const emptyDraft: Draft = { code: "", language: "C++", notes: "" };
const grades = [
  { grade: 1, label: "Again", hint: "Forgot it or needed a hint." },
  { grade: 2, label: "Hard", hint: "Recalled it, but it was slow or shaky." },
  { grade: 3, label: "Good", hint: "Recalled it on your own, with normal effort." },
  { grade: 4, label: "Easy", hint: "Recalled it immediately, no struggle." },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric",
});
const historyDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric",
});
const nyDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});

function dueDate(day: string) {
  // An absolute midnight UTC would display as the previous day in New York.
  return dateFormat.format(new Date(`${day}T12:00:00Z`));
}

function elapsed(start: number) {
  return Math.max(0, Math.floor((Date.now() - start) / 1000));
}

function ReviewTimer({ start, target, finish }: { start: number; target: number; finish: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const tick = () => setSeconds(elapsed(start));
    const id = window.setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, [start]);
  const phase = timerPhase(seconds, target);
  return <div className={styles.timer} data-phase={phase}>
    <Clock3 size={17} />
    Full-code
    <strong role="timer">{elapsedLabel(seconds)}</strong>
    <Button type="button" size="sm" variant="outline" onClick={finish}>Finish</Button>
    <span>{phase === "target" ? "Target reached" : phase === "warning" ? "Finish and check edge cases" : `Aim for ${target} min`}</span>
  </div>;
}

function Editor({ draft, change, disabled, finish }: {
  draft: Draft; change: (value: Draft) => void; disabled: boolean; finish: () => void;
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
          onPaste={event => {
            if (event.clipboardData.getData("text/plain").trim()) finish();
          }}
          onChange={e => change({ ...draft, code: e.target.value })} />
      </label>
      <label>
        Notes
        <Textarea placeholder="What made this approach work? What edge case would break it?" value={draft.notes}
          onChange={e => change({ ...draft, notes: e.target.value })} />
      </label>
    </fieldset>
  );
}

function HistoryPanel({ problem, selected, disabled, choose, onDelete }: {
  problem: Detail;
  selected?: string;
  disabled: boolean;
  choose: (key: string, id: string | null) => void;
  onDelete: (change: Pick<Update, "deleteAttemptRevision" | "deleteSolutionId">) => void;
}) {
  const { solutions, history, bestId } = problem;
  const numbers = new Map(solutions.map((s, i) => [s.id, solutions.length - i]));
  const linked = new Set(history.map(item => item.solutionId).filter(Boolean) as string[]);
  const unused = solutions.filter(s => !linked.has(s.id));
  const rows: {
    key: string;
    revision?: number;
    grade?: Grade;
    solutionId?: string | null;
    createdAt: string;
    mode?: ReviewMode | null;
    durationSeconds?: number | null;
  }[] = [
    ...history.map((item) => ({
      key: `attempt-${item.revision}`,
      ...item,
    })),
    ...unused.map(s => ({
      key: `version-${s.id}`,
      solutionId: s.id,
      createdAt: s.createdAt,
      durationSeconds: s.durationSeconds,
    })),
  ];
  rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const days = new Map<string, typeof rows>();
  for (const row of rows) {
    const day = nyDay.format(new Date(row.createdAt));
    const entries = days.get(day);
    if (entries) entries.push(row);
    else days.set(day, [row]);
  }

  return (
    <aside className={styles.history}>
      <section className={styles.panel}>
        <h2><History /> History <span>{days.size}</span></h2>
        {!rows.length && <p>Rate an attempt or save a version to build history.</p>}
        <div className={styles.list}>
          {Array.from(days, ([day, entries]) => {
            const row = entries.find(item => item.key === selected) ?? entries[0];
            const version = row.solutionId && numbers.get(row.solutionId);
            const active = selected === row.key;
            const shared = row.solutionId && history.some(other =>
              other.revision !== row.revision && other.solutionId === row.solutionId);
            const deleteLabel = row.grade ? "attempt" : "saved version";
            const date = historyDate.format(new Date(row.createdAt));
            const label = row.grade ? grades[row.grade - 1].label : "Saved";
            return (
              <div
                key={day}
                className={`${styles.historyRow}${active ? ` ${styles.historyRowActive}` : ""}`}
              >
                <button
                  type="button"
                  className={styles.historySelect}
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => choose(row.key, row.solutionId ?? null)}
                >
                  <span className={styles.historyMain}>
                    {row.grade ? (
                      <strong className={styles.grade} data-grade={row.grade}>
                        {label}
                      </strong>
                    ) : (
                      <strong className={styles.saved}>{label}</strong>
                    )}
                    {version && (
                      <span className={styles.versionChip}>
                        v{version}
                        {bestId === row.solutionId && <Pin />}
                      </span>
                    )}
                  </span>
                  {!row.solutionId && <small>No saved solution</small>}
                  {row.durationSeconds != null && <small>
                    {row.mode === "mental" ? "Mental · " : ""}{elapsedLabel(row.durationSeconds)}
                  </small>}
                  <time dateTime={day}>{date}</time>
                </button>
                {(row.revision || row.solutionId) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={styles.historyDelete}
                    aria-label={`Delete ${label} ${deleteLabel} from ${date}`}
                    disabled={disabled}
                    onClick={() => {
                      const consequence = shared ? "The shared version will stay saved."
                        : version ? `Version ${version} and its notes will also be deleted.` : "";
                      if (window.confirm(`Delete this ${deleteLabel} from ${date}? ${consequence}`)) {
                        onDelete(row.revision ? { deleteAttemptRevision: row.revision } : { deleteSolutionId: row.solutionId! });
                      }
                    }}
                  >
                    <Trash2 />
                  </Button>
                )}
                {entries.length > 1 && (
                  <select
                    className={styles.versionPicker}
                    aria-label={`Version for ${date}`}
                    disabled={disabled}
                    value={row.key}
                    onChange={event => {
                      const item = entries.find(entry => entry.key === event.target.value);
                      if (item) choose(item.key, item.solutionId ?? null);
                    }}
                  >
                    {entries.map(item => (
                      <option key={item.key} value={item.key}>
                        {item.solutionId ? `Version ${numbers.get(item.solutionId)}` : "No solution"}
                        {item.grade ? ` · ${grades[item.grade - 1].label}` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}

export function ProblemView(props: Props) {
  return <Attempt key={`${props.problem.slug}:${props.review}`} {...props} />;
}

function Attempt({ problem, nextSlug, review, today, example, localTutor, simulation }: Props) {
  const router = useRouter();
  const solutionPanel = useRef<HTMLElement>(null);
  const [data, setData] = useState(problem);
  const hasSolutions = problem.solutions.length > 0;
  const dueReview = data.status === "active" && !!data.due && data.due <= today;
  const [revealed, setRevealed] = useState(!dueReview && (hasSolutions || problem.history.length > 0));
  const [timed, setTimed] = useState<number | null>(null);
  const [finished, setFinished] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(false);
  const [optimal, setOptimal] = useState(false);
  const [suggestSuspend, setSuggestSuspend] = useState(false);
  const [view, setView] = useState<View>("mine");
  const [tutorOpen, setTutorOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [approachKey, setApproachKey] = useState("interview");
  const [selected, setSelected] = useState<string | null>(problem.bestId);
  const [historyKey, setHistoryKey] = useState<string>();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [rated, setRated] = useState<Grade | null>(null);
  const [editingRating, setEditingRating] = useState(false);
  const [pending, setPending] = useState<Grade | "save" | "pin" | "delete" | null>(null);
  const [error, setError] = useState<{ rating: boolean; message: string; stale?: boolean } | null>(null);
  const { slug, title, difficulty, topic, due, solutions, history, previews, bestId, revision } = data;
  const solution = historyKey && !selected ? undefined : solutions.find(s => s.id === selected) ?? solutions[0];
  const linkedAttempt = solution && history.find(item => item.solutionId === solution.id
    && (!historyKey || historyKey === `attempt-${item.revision}`));
  const solutionKey = linkedAttempt ? `attempt-${linkedAttempt.revision}` : solution && `version-${solution.id}`;
  const selectedKey = historyKey ?? (!draft || editing ? solutionKey : undefined);
  const solveSeconds = linkedAttempt ? linkedAttempt.durationSeconds : solution?.durationSeconds;
  const pinned = solution && solution.id === bestId;
  const base = editing && solution ? solution : emptyDraft;
  const changed = draft && (draft.code !== base.code || draft.language !== base.language || draft.notes !== base.notes);
  const saveDraft = changed && (draft.code.trim() || draft.notes.trim())
    ? { solution: draft, editSolutionId: editing ? solution?.id : undefined }
    : undefined;
  const busy = pending !== null;
  const finishedSeconds = finished !== null ? parseElapsed(finished) : null;
  const invalidTime = finished !== null && finishedSeconds === null;
  const todayAttempt = history.find(item => nyDay.format(new Date(item.createdAt)) === today);
  const ratedToday = !!todayAttempt || rated !== null;
  const shownGrade = rated ?? todayAttempt?.grade ?? null;
  const showRatings = !ratedToday || editingRating;
  const tutorPayload = draft ?? (solution ? {
    code: solution.code,
    language: solution.language,
    notes: solution.notes,
  } : null);

  const [returnNotice, setReturnNotice] = useState("");

  function closeTutor() {
    setTutorOpen(false);
    setReturnNotice("");
  }

  function openReference(next: "example" | "compare") {
    closeTutor();
    setView(next);
  }

  function approveTutor() {
    if (!simulation || busy) return;
    try {
      const path = location.pathname + location.search;
      const id = rememberTutor(sessionStorage, {
        path, revision, selected, historyKey, draft, editing, finished, unseen, optimal,
        editingRating, scrollY: window.scrollY, elapsedMs: timed === null ? null : Math.max(0, Date.now() - timed),
      });
      // Simulate a full document round trip without sending code to a provider.
      window.history.replaceState(window.history.state, "", path + "#tutor-return=" + id);
      location.reload();
    } catch {
      setReturnNotice("Couldn’t save this tab’s progress. Staying here with offline review.");
    }
  }

  useEffect(() => {
    if (!simulation || !location.hash.startsWith("#tutor-return=")) return;
    const restore = window.setTimeout(() => {
      const id = location.hash.slice("#tutor-return=".length);
      const path = location.pathname + location.search;
      window.history.replaceState(window.history.state, "", path);
      let result;
      try {
        result = resumeTutor(sessionStorage, id, path, problem.revision, simulation);
      } catch {
        // Storage may be unavailable after returning from consent.
      }
      if (!result) {
        setError({ rating: false, message: "Couldn’t restore the selected attempt. No code was sent." });
        return;
      }
      const { state, stale, start, outcome } = result;
      if (!stale) {
        setSelected(state.selected);
        setHistoryKey(state.historyKey);
        setEditing(state.editing);
        setEditingRating(state.editingRating);
      }
      setDraft(state.draft);
      setTimed(start);
      setFinished(state.finished);
      setUnseen(state.unseen);
      setOptimal(state.optimal);
      setRevealed(true);
      setTutorOpen(!stale);
      if (stale) {
        setError({ rating: false, message: state.draft
          ? "The problem changed. Your edits are here as a new draft. Review them before saving."
          : "The problem changed. Select the solution again before reviewing." });
      } else {
        setReturnNotice({
          approved: "Approval simulated. Showing offline feedback. No code was sent to ChatGPT.",
          cancelled: "Approval cancelled. Using offline review.",
          expired: "Approval expired. Using offline review.",
          limited: "ChatGPT limit reached. Using offline review.",
          changed: "",
        }[outcome]);
      }
      window.requestAnimationFrame(() => window.scrollTo(0, state.scrollY));
    }, 0);
    return () => window.clearTimeout(restore);
  }, [simulation, problem.revision]);

  function finishTimer() {
    if (timed && finished === null) setFinished(elapsedLabel(elapsed(timed)));
  }

  function resetTimer() {
    setTimed(null);
    setFinished(null);
    setUnseen(false);
    setOptimal(false);
  }

  function submitGrade(grade: Grade) {
    if (busy || invalidTime || (!!changed && !saveDraft)) return;
    const update: Omit<Update, "revision"> = { grade, ...saveDraft };
    if (!editingRating) {
      // Reuse the time when rating a solution saved earlier today, even after a reload.
      if (solution && (!draft || editing) && nyDay.format(new Date(solution.createdAt)) === today
        && solution.durationSeconds != null) {
        update.mode = "full_code";
        update.durationSeconds = solution.durationSeconds;
      }
      if (unseen && !history.length && !data.imported && (timed || update.mode)) {
        update.isUnseen = true;
        update.optimal = optimal;
      }
    }
    if (!editingRating && solution && !draft) {
      update.solutionId = solution.id;
    }
    save(update);
  }

  function openInput() {
    resetTimer();
    setRevealed(true);
    setEditing(false);
    setHistoryKey(undefined);
    setDraft(emptyDraft);
    setView("mine");
  }

  function startFullCode() {
    openInput();
    setTimed(Date.now());
  }

  function writeDraft() {
    setRevealed(true);
    setView("mine");
    if (!draft) {
      setEditing(false);
      setDraft(emptyDraft);
    }
  }

  function openLeetCode() {
    if (!draft) startFullCode();
    else if (!editing && !timed && finished === null && !draft.code.trim()) setTimed(Date.now());
    window.open(`https://leetcode.com/problems/${slug}/`, "_blank", "noopener,noreferrer");
  }

  async function save(update: Omit<Update, "revision">) {
    if (busy || ((update.grade || update.solution) && invalidTime)) return;
    if ((update.solution && !update.editSolutionId) || (update.grade && !editingRating)) {
      const seconds = finishedSeconds ?? (timed ? elapsed(timed) : null);
      if (seconds != null) {
        update = { ...update, mode: "full_code", durationSeconds: seconds };
        setFinished(elapsedLabel(seconds));
      }
    }
    const rating = !!update.grade;
    const deleting = update.deleteAttemptRevision !== undefined || !!update.deleteSolutionId;
    setPending(
      update.grade
        ?? (deleting ? "delete" : update.solution ? "save" : "pin"),
    );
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
      if (deleting || update.grade || (update.solution && !update.editSolutionId)) setHistoryKey(undefined);
      if (deleting && !result.solutions.some(s => s.id === selected)) setSelected(result.bestId);
      if (update.solution) {
        setSelected(update.editSolutionId ?? result.solutions[0].id);
        setView("mine");
        setTimed(null);
        setFinished(null);
      }
      if (update.grade) {
        setRevealed(true);
        resetTimer();
        const duration = result.history[0]?.durationSeconds;
        setSuggestSuspend(difficulty === "Easy" && update.grade >= 3 && duration != null && duration < 600);
        setRated(update.grade);
        setEditingRating(false);
      }
      if (deleting || update.status) setSuggestSuspend(false);
      if (update.status && !timed) {
        setRevealed(update.status !== "active" || !result.due || result.due > today);
        setView("mine");
      }
      if (deleting) {
        const removed = history.find(item => item.revision === update.deleteAttemptRevision);
        if (removed && nyDay.format(new Date(removed.createdAt)) === today) {
          setRated(null);
        }
      }
      if (update.solution || update.grade) {
        setDraft(null);
        setEditing(false);
      }
      router.refresh();
    } catch {
      setError({
        rating,
        message: deleting
          ? "Couldn’t delete that attempt. Check your connection and try again."
          : "Couldn’t confirm the save. Check your connection and try again.",
      });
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
    <Button className={styles.action} variant={revealed ? "outline" : "default"} onClick={openLeetCode}>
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
            {revealed && topic && <span>Roadmap · {topic}</span>}
            {due && data.status === "active" && (
              <span>
                <CalendarDays size={15} />
                {due < today ? "Overdue since" : "Due"} {dueDate(due)}
              </span>
            )}
            {data.status !== "active" ? <>
              <span>Reviews {data.status}</span>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => save({ status: "active" })}>Resume reviews</Button>
            </> : difficulty === "Easy" && due && !suggestSuspend && !timed && (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => save({ status: "suspended" })}>
                Suspend / Mastered
              </Button>
            )}
          </div>
        </div>
        {revealed && openProblem}
      </header>

      {suggestSuspend && data.status === "active" && <section className={styles.studyReminder} role="status">
        <div className={styles.row}>
          <strong>Solved cleanly in under 10 minutes. Suspend this Easy card?</strong>
          <div className={styles.actions}>
            <Button disabled={busy} onClick={() => save({ status: "suspended" })}>Suspend</Button>
            <Button variant="outline" onClick={() => setSuggestSuspend(false)}>Keep reviewing</Button>
          </div>
        </div>
      </section>}
      {timed && finished === null && <ReviewTimer start={timed} finish={finishTimer}
        target={review || dueReview ? 30 : aimMinutes(slug, difficulty)} />}
      {finished !== null && (
        <div className={styles.timer}>
          <Clock3 size={17} />
          <label htmlFor="solve-time">Solve time</label>
          <Input id="solve-time" value={finished} placeholder="MM:SS" aria-invalid={invalidTime}
            disabled={busy} className="w-24 tabular-nums" onChange={e => setFinished(e.target.value)} />
          {invalidTime && <small>Use minutes and seconds, e.g. 12:30.</small>}
          {timed && <Button size="sm" variant="outline" disabled={busy || invalidTime} onClick={() => {
            setTimed(Date.now() - (finishedSeconds ?? 0) * 1000);
            setFinished(null);
          }}>Resume</Button>}
          <Button size="sm" variant="ghost" disabled={busy} onClick={resetTimer}>Remove time</Button>
        </div>
      )}
      {timed && difficulty === "Medium" && !history.length && !data.imported && !problem.versions && (
        <div className={styles.benchmark}>
          <label><input type="checkbox" checked={unseen} onChange={e => setUnseen(e.target.checked)} /> First time seeing this problem</label>
          {unseen && <label><input type="checkbox" checked={optimal} onChange={e => setOptimal(e.target.checked)} /> Solved optimally without help</label>}
        </div>
      )}
      {ratedToday && review && <div className={styles.actions}>
        <Link className={styles.back} href="/">Choose another review</Link>
        {nextSlug && <Link className={styles.back} href={`/problems/${nextSlug}?review=1`}>Next review <ArrowRight size={16} /></Link>}
      </div>}
      {!revealed && alert}
      {!revealed ? (
        <section className={`${styles.panel} ${styles.intro}`}>
          <div>
            <h2>Try it from memory</h2>
            <p>Before coding, explain why your approach works and name an input that could break it.</p>
            <span className={styles.studyAim}><Clock3 size={15} /> Aim for {dueReview ? 30 : aimMinutes(slug, difficulty)} minutes</span>
          </div>
          <div className={styles.actions}>
            {openProblem}
            <Button variant="outline" className={styles.action} onClick={startFullCode}>
              <CodeXml /> {dueReview ? "Start full-code" : "Start timer"}
            </Button>
            {dueReview ? <Button variant="link" onClick={() => setRevealed(true)}>View history and solutions</Button> :
              <Button variant="ghost" onClick={openInput}><FileCode2 /> Input solution</Button>}
          </div>
        </section>
      ) : (
        <div className={`${styles.layout}${tutorOpen || view === "example" || view === "compare" ? ` ${styles.tutorExpanded}` : ""}`}>
          <div className={styles.main}>
            <section className={styles.panel} ref={solutionPanel} tabIndex={-1} aria-label="Solution">
              <div className={styles.toolbar}>
                <div className={styles.switcher} role="group" aria-label="Solution view">
                  {example && (
                    <Button variant="ghost" aria-pressed={view === "example"} onClick={() => openReference("example")}>
                      <CodeXml /> C++23 examples
                    </Button>
                  )}
                  {example && (
                    <Button variant="ghost" aria-pressed={view === "compare"} onClick={() => openReference("compare")}>
                      <Columns2 /> Compare
                    </Button>
                  )}
                  <Button variant="ghost" aria-pressed={view === "mine"}
                    onClick={() => {
                      if (draft) setView("mine");
                      else if (!solution) openInput();
                      else setView("mine");
                    }}>
                    <FileCode2 /> {draft ? "My draft" : solution ? "My solution" : "Add solution"}
                  </Button>
                </div>
                <div className={styles.toolbarActions}>
                  {!tutorOpen && view === "mine" && (
                    <TutorAskButton payload={tutorPayload} disabled={busy} onOpen={() => setTutorOpen(true)} />
                  )}
                  <div className={styles.ratingSlot}>
                    {showRatings ? (
                      <Select
                        value={shownGrade != null ? String(shownGrade) : null}
                        onValueChange={value => {
                          if (value == null) return;
                          submitGrade(Number(value) as Grade);
                        }}
                      >
                        <SelectTrigger
                          size="sm"
                          className={styles.toolbarSelect}
                          aria-label={editingRating ? "Change rating" : "Rate attempt"}
                          disabled={busy || invalidTime || !!(changed && !saveDraft)}
                        >
                          <SelectValue placeholder={editingRating ? "Change rating" : "Rate"}>
                            {() => (editingRating ? "Change rating" : "Rate")}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent
                          align="end"
                          side="bottom"
                          sideOffset={6}
                          alignItemWithTrigger={false}
                          className={styles.rateMenu}
                        >
                          {grades.map(({ grade, label, hint }) => (
                            <SelectItem key={grade} value={String(grade)}>
                              <span className={styles.rateOption}>
                                <strong className={styles.grade} data-grade={grade}>{label}</strong>
                                <span>{hint}</span>
                                <span className={styles.rateNext}>Next · {dueDate(previews[grade])}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : shownGrade ? (
                      <div className={styles.ratedChip} role="status">
                        <span className={styles.rateTriggerText}>
                          <CheckCircle2 size={14} aria-hidden /> Rated {grades[shownGrade - 1].label}
                          {due && data.status === "active" && <span className={styles.ratedNext}> · {dueDate(due)}</span>}
                        </span>
                        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditingRating(true)}>
                          Change
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {changed && !saveDraft && (
                <p>Add code or notes, or cancel your edit to rate without saving.</p>
              )}
              <div className={`${styles.solutionSplit}${tutorOpen ? ` ${styles.tutorOpen}` : ""}`}>
                <div className={styles.solutionPane}>
                  {view === "example" && example ? (
                    <>
                      {draft && !editing && (
                        <div className={styles.sheetGate}>
                          <p>What stays true after each step? Close the example and try it from memory.</p>
                          <Button onClick={writeDraft}>
                            <FileCode2 /> Write my solution
                          </Button>
                        </div>
                      )}
                      <CppReference
                        example={example}
                        title={title}
                        topic={topic}
                        approachKey={approachKey}
                        onApproachChange={setApproachKey}
                      />
                    </>
                  ) : view === "compare" && example ? (
                    <ApproachCompare example={example} />
                  ) : (
                    <>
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
                            <Button variant="outline" disabled={busy} onClick={startFullCode}>
                              <Plus /> {solution ? "New" : "Add solution"}
                            </Button>
                          </div>
                        )}
                      </div>
                      {draft ? (
                        <>
                          <Editor draft={draft} change={setDraft} disabled={busy} finish={finishTimer} />
                          <div className={styles.row}>
                            <p>{editing
                              ? history.filter(item => item.solutionId === solution?.id).length > 1
                                ? "This edit updates every attempt that shares this solution."
                                : "Changes keep the original date and version."
                              : "Saving a version marks the problem complete. Rating sets the next review."}</p>
                            <div className={styles.actions}>
                              {!editing && !timed && finished === null && (
                                <Button variant="ghost" disabled={busy} onClick={() => setFinished("")}>
                                  <Clock3 /> Add time
                                </Button>
                              )}
                              <Button variant="ghost" disabled={busy} onClick={() => {
                                setDraft(null);
                                setEditing(false);
                                resetTimer();
                              }}>Cancel</Button>
                              <Button disabled={busy || invalidTime || !saveDraft} onClick={() => saveDraft && save(saveDraft)}>
                                {pending === "save" ? "Saving…" : editing ? "Save changes" : "Save version"}
                              </Button>
                            </div>
                          </div>
                        </>
                      ) : solution ? (
                        <>
                          <div className={`${styles.row} ${styles.detail}`}>
                            <span>Version {solutions.length - solutions.indexOf(solution)} {solution.language && `· ${solution.language}`}
                              {solveSeconds != null && ` · ${elapsedLabel(solveSeconds)}`}</span>
                            <Button variant="ghost" size="sm" disabled={busy} aria-pressed={pinned}
                              className={pinned ? styles.best : undefined}
                              onClick={() => save({ bestId: pinned ? null : solution.id })}>
                              <Pin /> {pending === "pin" ? "Saving…" : pinned ? "Unpin best" : "Pin as best"}
                            </Button>
                          </div>
                          {solution.code && <pre tabIndex={0}><code>{solution.code}</code></pre>}
                          {solution.notes && <div className={styles.notes}><h3>Notes</h3>{solution.notes}</div>}
                        </>
                      ) : <p>{historyKey ? "No solution was saved with this rating." : "No saved solution yet. Add code or notes now, or just rate your attempt."}</p>}
                    </>
                  )}
                </div>
                <aside
                  id="tutor-panel"
                  className={styles.tutorPane}
                  aria-label="Tutor"
                  aria-hidden={!tutorOpen}
                  inert={!tutorOpen || undefined}
                >
                  {tutorOpen && (
                    <TutorPanel
                      previous={feedback.find(item => item.slug === slug && item.code === tutorPayload?.code &&
                        item.language === tutorPayload.language)}
                      onReview={item => setFeedback(items => [item, ...items.filter(old =>
                        old.code !== item.code || old.language !== item.language)].slice(0, 20))}
                      localTutor={!simulation && localTutor}
                      onApprove={simulation && tutorPayload?.code.trim() ? approveTutor : undefined}
                      returnNotice={returnNotice}
                      slug={slug}
                      payload={tutorPayload}
                      disabled={busy}
                      onClose={closeTutor}
                    />
                  )}
                </aside>
              </div>
              {alert}
            </section>
          </div>
          {!tutorOpen && view === "mine" && (
            <HistoryPanel
              problem={data}
              selected={selectedKey}
              disabled={busy || !!changed}
              choose={(key, id) => {
                resetTimer();
                setDraft(null);
                setEditing(false);
                setHistoryKey(key);
                setView("mine");
                setSelected(id);
                solutionPanel.current?.focus({ preventScroll: true });
                solutionPanel.current?.scrollIntoView({ block: "nearest" });
              }}
              onDelete={save}
            />
          )}
        </div>
      )}
    </div>
  );
}
