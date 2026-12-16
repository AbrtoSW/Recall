"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { TutorAskButton, TutorPanel, type TutorAskResult } from "@/components/tutor-panel";
import type { TutorNotice, TutorReview } from "@/lib/tutor";
import type { Detail, Grade, Update } from "@/lib/types";
import { buildApproachOptions, type CppExample } from "@/lib/cpp";
import { aimMinutes, studyPractices } from "@/lib/study";
import styles from "./problem.module.css";

const CppReference = dynamic(() => import("./cpp-reference").then(m => m.CppReference), {
  loading: () => <p className={styles.tabLoading} role="status">Loading C++23 solutions…</p>,
});
const ApproachCompare = dynamic(() => import("./cpp-reference").then(m => m.ApproachCompare), {
  loading: () => <p className={styles.tabLoading} role="status">Loading approach compare…</p>,
});

type Props = { problem: Detail; nextSlug: string | null; review: boolean; today: string; example?: CppExample };
type Draft = NonNullable<Update["solution"]>;
type View = "example" | "compare" | "mine";
const emptyDraft: Draft = { code: "", language: "C++", notes: "" };
const grades = [
  { grade: 1, label: "Again", hint: "Forgot it or needed a peek/help. Review tomorrow." },
  { grade: 2, label: "Hard", hint: "Recalled it, but it was slow or shaky." },
  { grade: 3, label: "Good", hint: "Recalled it on your own, with normal effort." },
  { grade: 4, label: "Easy", hint: "Recalled it immediately, no struggle." },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short",
});
const nyDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});

function dueDate(day: string) {
  // An absolute midnight UTC would display as the previous day in New York.
  return dateFormat.format(new Date(`${day}T12:00:00Z`));
}

function Timestamp({ value }: { value: string }) {
  const date = new Date(value);
  return <time dateTime={value}>{dateFormat.format(date)} · {timeFormat.format(date)}</time>;
}

function StudyReminder({ slug, difficulty, review }: {
  slug: string; difficulty: Detail["difficulty"]; review: boolean;
}) {
  const minutes = aimMinutes(slug, difficulty);
  return (
    <aside className={styles.studyReminder} aria-label="Study reminder">
      <p className={styles.studyAim}>
        <Clock3 size={15} aria-hidden />
        Aim for {minutes} minutes of solo effort{review ? " on this review" : ""}.
      </p>
      <ul>
        {studyPractices.map(item => <li key={item}>{item}</li>)}
      </ul>
    </aside>
  );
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

function HistoryPanel({ problem, selected, disabled, choose, onDelete }: {
  problem: Detail;
  selected?: string;
  disabled: boolean;
  choose: (id: string) => void;
  onDelete: (attemptRevision: number) => void;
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
    saved?: boolean;
  }[] = [
    ...history.map((item) => ({
      key: `attempt-${item.revision}`,
      revision: item.revision,
      grade: item.grade,
      solutionId: item.solutionId,
      createdAt: item.createdAt,
    })),
    ...unused.map(s => ({
      key: `version-${s.id}`,
      solutionId: s.id,
      createdAt: s.createdAt,
      saved: true,
    })),
  ];
  const count = history.length + unused.length;

  return (
    <aside className={styles.history}>
      <section className={styles.panel}>
        <h2><History /> History <span>{count}</span></h2>
        {!rows.length && <p>Rate an attempt or save a version to build history.</p>}
        <div className={styles.list}>
          {rows.map(row => {
            const version = row.solutionId && numbers.get(row.solutionId);
            const clickable = !!row.solutionId;
            const active = !!row.solutionId && selected === row.solutionId;
            const label = row.grade ? grades[row.grade - 1].label : "Saved";
            return (
              <div
                key={row.key}
                className={`${styles.historyRow}${active ? ` ${styles.historyRowActive}` : ""}`}
              >
                <button
                  type="button"
                  className={styles.historySelect}
                  aria-pressed={active}
                  disabled={disabled || !clickable}
                  onClick={() => row.solutionId && choose(row.solutionId)}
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
                  <Timestamp value={row.createdAt} />
                </button>
                {row.revision !== undefined && row.grade !== undefined && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={styles.historyDelete}
                    aria-label={`Delete ${label} attempt`}
                    disabled={disabled}
                    onClick={() => onDelete(row.revision!)}
                  >
                    <Trash2 />
                  </Button>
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

function Attempt({ problem, nextSlug, review, today, example }: Props) {
  const router = useRouter();
  const solutionPanel = useRef<HTMLElement>(null);
  const [data, setData] = useState(problem);
  const hasSolutions = problem.solutions.length > 0;
  const startNewAttempt = hasSolutions;
  const [revealed, setRevealed] = useState(hasSolutions);
  const [view, setView] = useState<View>(startNewAttempt && example ? "example" : "mine");
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorPending, setTutorPending] = useState(false);
  const [tutorReview, setTutorReview] = useState<TutorReview | null>(null);
  const [tutorModel, setTutorModel] = useState<string | null>(null);
  const [tutorNotice, setTutorNotice] = useState<TutorNotice | null>(null);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [approachKey, setApproachKey] = useState("interview");
  const [selected, setSelected] = useState<string | null>(problem.bestId);
  const [draft, setDraft] = useState<Draft | null>(startNewAttempt ? emptyDraft : null);
  const [editing, setEditing] = useState(false);
  const [rated, setRated] = useState<Grade | null>(null);
  const [editingRating, setEditingRating] = useState(false);
  const [pending, setPending] = useState<Grade | "save" | "pin" | "delete" | null>(null);
  const [error, setError] = useState<{ rating: boolean; message: string; stale?: boolean } | null>(null);
  const { slug, title, difficulty, topic, due, solutions, history, previews, bestId, revision } = data;
  const solution = solutions.find(s => s.id === selected) ?? solutions[0];
  const pinned = solution && solution.id === bestId;
  const base = editing ? solution : emptyDraft;
  const changed = draft && (draft.code !== base.code || draft.language !== base.language || draft.notes !== base.notes);
  const saveDraft = changed && (draft.code.trim() || draft.notes.trim()) ? draft : undefined;
  const busy = pending !== null;
  const todayAttempt = history.find(item => nyDay.format(new Date(item.createdAt)) === today);
  const ratedToday = !!todayAttempt || rated !== null;
  const shownGrade = rated ?? todayAttempt?.grade ?? null;
  const showRatings = !ratedToday || editingRating;
  const tutorPayload = draft ?? (solution ? {
    code: solution.code,
    language: solution.language,
    notes: solution.notes,
  } : null);

  const approachOptions = useMemo(
    () => (example ? buildApproachOptions(example) : []),
    [example],
  );

  useEffect(() => {
    if (!approachOptions.length) return;
    if (!approachOptions.some(item => item.key === approachKey)) {
      setApproachKey(approachOptions[0].key);
    }
  }, [approachOptions, approachKey]);

  function submitGrade(grade: Grade) {
    if (busy || (!!changed && !saveDraft)) return;
    if (saveDraft) save({ grade, solution: saveDraft });
    else if (solution) save({ grade, solutionId: solution.id });
    else save({ grade });
  }

  function openInput() {
    setRevealed(true);
    setEditing(false);
    setDraft(emptyDraft);
    setView(example ? "example" : "mine");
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
    openInput();
    window.open(`https://leetcode.com/problems/${slug}/`, "_blank", "noopener,noreferrer");
  }

  function closeTutor() {
    setTutorOpen(false);
    setTutorPending(false);
    setTutorError(null);
  }

  function runTutor(run: Promise<TutorAskResult>) {
    setView("mine");
    if (!solution && !draft) {
      setEditing(false);
      setDraft(emptyDraft);
    }
    setTutorOpen(true);
    setTutorPending(true);
    setTutorError(null);
    setTutorNotice(null);
    run.then(result => {
      setTutorPending(false);
      if (result.error) {
        setTutorError(result.error);
        return;
      }
      setTutorReview(result.review ?? null);
      setTutorModel(result.model ?? null);
      setTutorNotice(result.notice ?? null);
    });
  }

  async function save(update: Omit<Update, "revision">) {
    if (busy) return;
    const rating = !!update.grade;
    const deleting = update.deleteAttemptRevision !== undefined;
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
      if (update.solution) {
        setSelected(result.solutions[0].id);
        setView("mine");
      }
      if (update.grade) {
        setRated(update.grade);
        setEditingRating(false);
      }
      if (deleting) {
        const removed = history.find(item => item.revision === update.deleteAttemptRevision);
        if (removed && nyDay.format(new Date(removed.createdAt)) === today) {
          setRated(null);
        }
      }
      setDraft(null);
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

      {revealed && <StudyReminder slug={slug} difficulty={difficulty} review={review} />}

      {!revealed ? (
        <section className={`${styles.panel} ${styles.intro}`}>
          <div className={styles.symbol}><CodeXml size={31} strokeWidth={1.8} /></div>
          <h2>Solve from memory</h2>
          <p>
            Try the problem on LeetCode, then come back to paste your solution and rate the attempt.
            C++23 examples stay optional until you open them.
          </p>
          <StudyReminder slug={slug} difficulty={difficulty} review={review} />
          <div className={styles.actions}>
            {openProblem}
            <Button variant="outline" className={styles.action} onClick={openInput}>
              <FileCode2 /> Input solution
            </Button>
          </div>
        </section>
      ) : (
        <div className={`${styles.layout}${tutorOpen || view === "example" || view === "compare" ? ` ${styles.tutorExpanded}` : ""}`}>
          <div className={styles.main}>
            <section className={styles.panel} ref={solutionPanel} tabIndex={-1} aria-label="Solution">
              <div className={styles.toolbar}>
                <div className={styles.switcher} role="group" aria-label="Solution view">
                  {example && (
                    <Button variant="ghost" aria-pressed={view === "example"} onClick={() => setView("example")}>
                      <CodeXml /> C++23 examples
                    </Button>
                  )}
                  {example && approachOptions.length >= 2 && (
                    <Button variant="ghost" aria-pressed={view === "compare"} onClick={() => setView("compare")}>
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
                  {!tutorOpen && (
                    <>
                      {view === "mine" && (
                        <TutorAskButton
                          slug={slug}
                          payload={tutorPayload}
                          disabled={busy || tutorPending}
                          onStarted={runTutor}
                        />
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
                              disabled={busy || !!(changed && !saveDraft)}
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
                              {due && <span className={styles.ratedNext}> · {dueDate(due)}</span>}
                            </span>
                            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditingRating(true)}>
                              Change
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className={`${styles.solutionSplit}${tutorOpen ? ` ${styles.tutorOpen}` : ""}`}>
                <div className={styles.solutionPane}>
                  {view === "example" && example ? (
                    <>
                      {draft && !editing && (
                        <div className={styles.sheetGate}>
                          <p>Review this solution sheet, then write your version.</p>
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
                            <Button variant="outline" disabled={busy} onClick={openInput}>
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
                      {changed && !saveDraft && <p>Add code or notes, or cancel your edit to rate without saving.</p>}
                      {error?.rating && alert}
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
                      slug={slug}
                      payload={tutorPayload}
                      disabled={busy || tutorPending}
                      pending={tutorPending}
                      review={tutorReview}
                      model={tutorModel}
                      notice={tutorNotice}
                      error={tutorError}
                      onClose={closeTutor}
                      onAskAgain={runTutor}
                    />
                  )}
                </aside>
              </div>
              {!error?.rating && alert}
            </section>
          </div>
          {!tutorOpen && view === "mine" && (
            <HistoryPanel
              problem={data}
              selected={solution?.id}
              disabled={busy || !!draft}
              choose={id => {
                setView("mine");
                setSelected(id);
                solutionPanel.current?.focus({ preventScroll: true });
                solutionPanel.current?.scrollIntoView({ block: "nearest" });
              }}
              onDelete={attemptRevision => save({ deleteAttemptRevision: attemptRevision })}
            />
          )}
        </div>
      )}
    </div>
  );
}
