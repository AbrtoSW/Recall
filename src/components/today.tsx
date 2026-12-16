"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Brackets, CalendarDays, Check, ChevronRight, Clock3, CodeXml, Compass, Flame, Hash, Layers, Network, PanelsTopLeft, ScanLine, SlidersHorizontal } from "lucide-react";
import { catalog, DAILY_NEW, dailyPlan, dueQueue, exploreTopic } from "@/lib/catalog";
import type { Dashboard, Problem, Summary } from "@/lib/types";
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

function ProblemRow({ problem, href, status, statusClass, done }: {
  problem: Problem; href: string; status: string; statusClass: string; done?: boolean;
}) {
  const Icon = tiles[problem.topic as keyof typeof tiles] ?? CodeXml;
  return <Link key={problem.slug} className={`queue-row${done ? " done" : ""}`} href={href}>
    <span className="problem-name"><span className="tile"><Icon /></span>{problem.title}</span>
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

function Explore({ items, completed, topic, remaining }: {
  items: Problem[]; completed: Summary[]; topic: string | null; remaining: number;
}) {
  if (!remaining && !completed.length) {
    return <section className="panel card suggestion">
      <h2 className="section-title"><Compass size={20} />Explore</h2>
      <p className="empty">Every NeetCode problem is on your schedule. Keep reviewing.</p>
    </section>;
  }
  return <section className="panel queue explore">
    <div className="section-title">
      <h2>New to explore <span className="count">{remaining ? items.length : 0}</span></h2>
    </div>
    <p className="explore-hint">
      {!remaining
        ? `Today’s ${DAILY_NEW} new problems are done.`
        : topic
          ? `${remaining} new ${remaining === 1 ? "problem" : "problems"} left today in ${topic} — stay with the pattern you’re studying.`
          : `${remaining} new ${remaining === 1 ? "problem" : "problems"} left today in your current NeetCode topic.`}
    </p>
    {completed.length ? <>
      <p className="queue-label">Done today</p>
      {completed.map(p => (
        <ProblemRow
          key={p.slug}
          problem={p}
          href={`/problems/${p.slug}`}
          status="Done"
          statusClass="done"
          done
        />
      ))}
    </> : null}
    {remaining && items.length ? <>
      <p className="queue-label">Still to do</p>
      {items.map(p => (
        <ProblemRow
          key={p.slug}
          problem={p}
          href={`/problems/${p.slug}`}
          status={p.topic}
          statusClass="due explore-topic"
        />
      ))}
    </> : null}
    {remaining && !items.length && <p className="empty compact">No more untried problems in this topic.</p>}
  </section>;
}

export function Today({ data }: { data: Dashboard }) {
  const { problems, today } = data;
  const plan = dailyPlan(data);
  const queue = plan.reviewsPending;
  const explore = plan.explore;
  const studying = plan.newCompleted[0]?.topic ?? explore[0]?.topic ?? exploreTopic(data);
  const late = queue.filter(p => p.due! < today).length;
  const upcoming = problems.flatMap(p => p.due ? [p.due] : []).sort()[0];
  const newLabel = `${plan.newTarget} new`;
  const reviewLabel = plan.reviewTarget === 1 ? "1 review" : `${plan.reviewTarget} reviews`;
  return <>
    <div className="page-heading">
      <h1>Today</h1>
      <span className="date"><CalendarDays size={16} />{dateLabel(today, true)}</span>
      <AddProblem />
    </div>
    <section className="hero">
      <h2>{plan.complete ? "Done for today" : `${newLabel} · ${reviewLabel}`}</h2>
      <p>{plan.complete
        ? "Today’s new problems and reviews are finished. Come back tomorrow for the next set."
        : queue.length
          ? <>Do due reviews first, then new problems. {late} overdue <span>·</span> {queue.length - late} due today</>
          : upcoming
            ? `No reviews due. Next review on ${dateLabel(upcoming)}. New problems after that.`
            : explore.length
              ? "No reviews yet. Start with today’s new problems."
              : "Rate your first solve to start scheduling."}</p>
      <div className="plan-meters" aria-label="Today’s quota">
        <span><b>{plan.newDone}</b> / {plan.newTarget} new</span>
        <span><b>{plan.reviewsDone}</b> / {plan.reviewTarget} reviews</span>
      </div>
      <Link className="start" href={plan.complete ? "/roadmap" : queue.length ? reviewUrl(queue[0]) : explore[0] ? `/problems/${explore[0].slug}` : "/roadmap"}>
        {plan.complete ? "See roadmap" : queue.length ? "Start review" : explore[0] ? "Start today’s new" : "Explore roadmap"} <ArrowRight size={18} /></Link>
    </section>
    <div className="columns">
      <div className="today-main">
        {queue.length || plan.reviewsCompleted.length ? <Queue pending={queue} completed={plan.reviewsCompleted} today={today} /> : <section className="panel card suggestion">
          <h2 className="section-title"><Clock3 size={20} />Review queue</h2>
          <p className="empty">{upcoming ? `Nothing due today. Next review on ${dateLabel(upcoming)}.` : "No reviews scheduled yet."}</p>
        </section>}
        <Explore items={explore} completed={plan.newCompleted} topic={studying} remaining={plan.newRemaining} />
      </div>
      <aside className="sidebar"><Progress problems={problems} /><Activity {...data} /></aside>
    </div>
  </>;
}
