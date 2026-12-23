"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Brackets, CalendarDays, Check, ChevronRight, Clock3, CodeXml, Flame, Hash, Layers, Network, PanelsTopLeft, ScanLine, SlidersHorizontal } from "lucide-react";
import { catalog, dailyPlan } from "@/lib/catalog";
import type { Dashboard, Problem, SettingsChange, Summary } from "@/lib/types";
import { AddProblem } from "./workspace";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "./ui/dropdown-menu";

const dateLabel = (day: string, full = false) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
  timeZone: "America/New_York", month: full ? "long" : "short", day: "numeric", weekday: full ? "long" : undefined,
});

function Progress({ problems }: { problems: Summary[] }) {
  const solved = new Set(problems.filter(p => p.solved).map(p => p.slug));
  const scores = ["Easy", "Medium", "Hard"].map(level => {
    const all = catalog.filter(p => p.difficulty === level);
    return { level, count: all.filter(p => solved.has(p.slug)).length, total: all.length };
  });
  const total = scores.reduce((sum, s) => sum + s.count, 0);
  return <section className="panel card">
    <Link className="section-title" href="/roadmap">NeetCode 150<ArrowUpRight size={19} /></Link>
    <div className="progress-body">
      <div className="donut" style={{ background: `conic-gradient(#0ba775 ${total / 150 * 360}deg, #ebefed 0)` }}>
        <strong>{total}</strong><span>of 150</span>
      </div>
      <div className="stats">{scores.map(s => <div key={s.level}>
        <i className={s.level} />{s.level}
        <span><b>{s.count}</b> / {s.total}</span>
      </div>)}</div>
    </div>
  </section>;
}

function Activity({ activity, today }: Dashboard) {
  const now = Date.parse(today);
  const day = (offset: number) => new Date(now - offset * 86400000).toISOString().slice(0,10);
  let streak = 0;
  const start = activity[today] ? 0 : 1;
  while (activity[day(start + streak)]) streak++;
  const days = Array.from({ length: 7 * 17 }, (_, i) => day(118 - i));
  return <section className="panel card activity">
    <div className="section-title"><h2>Activity</h2><span className="streak">
      <Flame size={17} fill="#ffab47" color="#f48829" />{streak} day streak</span></div>
    <div className="heatmap">{days.map(key => {
      const n = activity[key] || 0;
      return <i key={key} title={`${dateLabel(key)} · ${n} ${n === 1 ? "attempt" : "attempts"}`} data-level={Math.min(4, n)} />;
    })}</div>
    <div className="legend">Less {[0,1,2,3,4].map(n => <i key={n} data-level={n} />)} More</div>
  </section>;
}

const tiles = { "Arrays & Hashing": Hash, "Stack": Brackets, "Sliding Window": PanelsTopLeft,
  "Trees": Network, "Intervals": ScanLine, "Linked List": Layers };
const reviewUrl = (p: Summary) => `/problems/${p.slug}?review=1`;

function ProblemRow({ problem, href, status, statusClass, done, details }: {
  problem: Problem; href: string; status: string; statusClass: string; done?: boolean; details?: React.ReactNode;
}) {
  const Icon = tiles[problem.topic as keyof typeof tiles] ?? CodeXml;
  return <Link prefetch={false} key={problem.slug} className={`queue-row${done ? " done" : ""}`} href={href}>
    <span className="problem-name"><span className="tile"><Icon /></span><span>{problem.title}{details}</span></span>
    <span className={`tag ${problem.difficulty}`}>{problem.difficulty}</span>
    <span className={statusClass}>{done ? <><Check size={14} /> {status}</> : status}</span>
    <ChevronRight size={17} color="#8b9692" />
  </Link>;
}

function Queue({ pending, completed, today }: { pending: Summary[]; completed: Summary[]; today: string }) {
  const [filter, setFilter] = useState("All");
  const visible = pending.filter(p => filter === "All" || (filter === "Today" ? p.due === today : p.due! < today));
  return <section className="panel queue">
    <div className="section-title">
      <h2>Review queue <span className="count">{visible.length}</span></h2>
      <DropdownMenu>
        <DropdownMenuTrigger className="filter"><SlidersHorizontal size={15} />{filter === "All" ? "Filter" : filter}</DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          {["All","Overdue","Today"].map(f => <DropdownMenuItem className="justify-between" key={f} onClick={() => setFilter(f)}>
            {f}{filter === f && <Check />}</DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    {visible.length ? <p className="queue-label">Pending</p> : null}
    {visible.map(p => {
      const days = (Date.parse(today) - Date.parse(p.due!)) / 86400000;
      return <ProblemRow
        key={p.slug}
        problem={p}
        href={reviewUrl(p)}
        details={<small className="triage">
          {p.topic} · {p.lapses} {p.lapses === 1 ? "lapse" : "lapses"}
          {p.imported && !p.attempts ? " · First check" : p.lastMode && ` · Last ${p.lastMode === "mental" ? "mental" : "full-code"}`}
        </small>}
        status={days ? `${days}d overdue` : "Today"}
        statusClass={days ? "late" : "due"}
      />;
    })}
    {!visible.length && !completed.length && <p className="empty">No reviews match this filter.</p>}
    {!visible.length && completed.length ? <p className="empty compact">No pending reviews.</p> : null}
    {completed.length ? <>
      <p className="queue-label">Done today</p>
      {completed.map(p => (
        <ProblemRow
          key={p.slug}
          problem={p}
          href={reviewUrl(p)}
          status="Done"
          statusClass="done"
          done
        />
      ))}
    </> : null}
  </section>;
}

function Explore({ items, completed }: { items: Problem[]; completed: Summary[] }) {
  return <section className={`panel explore${items.length ? " explore-active" : ""}`}>
    <h2 className="section-title">{completed.length ? "New today" : "New to explore"}</h2>
    {!completed.length && !items.length && <p className="explore-hint">All roadmap problems have been tried.</p>}
    {[...items, ...completed].map(p => {
      const Icon = tiles[p.topic as keyof typeof tiles] ?? CodeXml;
      return <Link className="explore-link" href={`/problems/${p.slug}`} key={p.slug}>
        <span className="tile"><Icon /></span>
        <span>{p.title}<small><span className={`tag ${p.difficulty}`}>{p.difficulty}</span>{p.topic}</small></span>
        {completed.length ? <Check size={18} aria-label="Done" /> : <ArrowRight size={21} />}
      </Link>;
    })}
  </section>;
}

export function Today({ data }: { data: Dashboard }) {
  const { problems, today } = data;
  const plan = dailyPlan(data);
  const queue = plan.reviewsPending;
  const explore = plan.explore;
  const { settings, reviewOnly, coldMediums } = data;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function update(change: SettingsChange) {
    setError("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/settings", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
        });
        if (response.status === 409) {
          setError("The study day changed. Refresh to see today’s plan.");
          return;
        }
        if (!response.ok) throw new Error();
        startTransition(() => router.refresh());
      } catch {
        setError("Couldn’t save study settings. Please try again.");
      }
    });
  }
  const late = queue.filter(p => p.due! < today).length;
  const upcoming = problems.flatMap(p => p.status === "active" && p.due ? [p.due] : []).sort()[0];
  const showToggle = reviewOnly || (plan.suggestReviewOnly && plan.newRemaining > 0);
  const start = explore[0] ? { href: `/problems/${explore[0].slug}`, label: "Start new problem" }
    : queue[0] ? { href: reviewUrl(queue[0]), label: "Start review" }
    : { href: "/roadmap", label: "See roadmap" };
  return <>
    <div className="page-heading">
      <h1>Today</h1>
      <span className="date"><CalendarDays size={16} />{dateLabel(today, true)}</span>
      <AddProblem />
    </div>
    <section className="hero">
      <div>
        <h2>{plan.complete ? "Done for today" : <>
          {plan.newRemaining > 0 && "1 new · "}
          {queue.length} {queue.length === 1 ? "review" : "reviews"}
        </>}</h2>
        <p>{reviewOnly ? "Reviews only today" : plan.complete ? "Today’s plan is complete" :
          late ? `${late} overdue · ${queue.length - late} due today` : explore.length ? "Ready for a new problem" : "Choose any due review"}
          {plan.reviewsDone > 0 && ` · ${plan.reviewsDone} of ${plan.reviewTarget} reviewed`}</p>
      </div>
      <div className="plan-actions">
        {showToggle && <Button variant="outline" size="sm" disabled={pending} onClick={() => update({ today, reviewOnly: !reviewOnly })}>
          {reviewOnly ? "Restore new target" : "Reviews only today"}
        </Button>}
        <Link className="start" href={start.href}>{start.label} <ArrowRight size={16} /></Link>
      </div>
    </section>
    {error && <p role="alert">{error}</p>}
    <div className="columns">
      <div className="today-main">
        {(!reviewOnly || plan.newCompleted.length > 0) && <Explore items={explore} completed={plan.newCompleted} />}
        {queue.length || plan.reviewsCompleted.length ? <Queue pending={queue} completed={plan.reviewsCompleted} today={today} /> : <section className="panel card suggestion">
          <h2 className="section-title"><Clock3 size={20} />Review queue</h2>
          <p className="empty">{upcoming ? `Nothing due today. Next review on ${dateLabel(upcoming)}.` : "No reviews scheduled yet."}</p>
        </section>}
      </div>
      <aside className="sidebar">
        <Progress problems={problems} />
        <Activity {...data} />
        {coldMediums.total > 0 && <section className="card panel">
          <h2 className="section-title">Cold Medium pass rate</h2>
          <p className="mt-2 text-sm">{Math.round(100 * coldMediums.passed / coldMediums.total)}% · {coldMediums.passed} of {coldMediums.total} unseen Mediums solved optimally in under 30 minutes. Goal ≥ 70%.</p>
        </section>}
        <details className="panel card">
          <summary className="font-semibold">Study settings</summary>
          <form className="study-settings" key={JSON.stringify(settings)} onSubmit={event => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            update({
              desiredRetention: Number(values.get("retention")) / 100,
              reviewOnlyThreshold: Number(values.get("threshold")),
              curriculum: values.get("order") === "standard" ? "standard" : "sprint",
            });
          }}>
            <label>New problem order
              <select name="order" defaultValue={settings.curriculum}>
                <option value="sprint">Interview Sprint</option>
                <option value="standard">Standard NeetCode 150</option>
              </select>
            </label>
            <p>Sprint follows your progress through core Mediums and revisits gaps later.</p>
            <label>Desired retention (80–85%)
              <input name="retention" type="number" min="80" max="85" required defaultValue={Math.round(settings.desiredRetention * 100)} />
            </label>
            <p>Applies to future ratings. Lower values schedule reviews further apart.</p>
            <label>Suggest reviews only at
              <input name="threshold" type="number" min="1" max="2147483647" required defaultValue={settings.reviewOnlyThreshold} />
            </label>
            <p>Number of due reviews</p>
            <Button type="submit" disabled={pending} variant="outline">{pending ? "Saving…" : "Save settings"}</Button>
            {error && <p role="alert">{error}</p>}
          </form>
        </details>
      </aside>
    </div>
  </>;
}
