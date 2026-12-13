"use client";

import Link from "next/link";
import { CheckCircle2, Circle, ChevronDown, ChevronRight, Pin, Search } from "lucide-react";
import { useState } from "react";
import { catalog, problemSlug, search } from "@/lib/catalog";
import type { Summary, Problem } from "@/lib/types";
import { Input } from "./ui/input";
import { AddProblem } from "./workspace";

export function Library({ problems, roadmap = false }: { problems: Summary[]; roadmap?: boolean }) {
  const [query, setQuery] = useState("");
  const tracked = new Map(problems.map(p => [p.slug, p]));
  const solved = (p: Problem) => tracked.get(p.slug)?.solved;
  const items = roadmap ? catalog : problems.slice().sort((a,b) =>
    (b.lastAttempt ?? "").localeCompare(a.lastAttempt ?? ""));
  const results = search(query, items);
  const topics = Array.from(new Set(results.map(p => p.topic)));
  const row = (p: Problem) => {
    const saved = tracked.get(p.slug);
    const versions = saved?.versions || 0;
    return <Link prefetch={false} className="library-row" href={`/problems/${p.slug}`} key={p.slug}>
      {solved(p) ? <CheckCircle2 aria-label="Solved" color="#059568" /> : <Circle aria-label="Unsolved" color="#c8cfcb" />}
      <span>{p.title}</span>
      {!roadmap && <small>{saved?.bestId && <Pin size={14} />}{versions} {versions === 1 ? "version" : "versions"}</small>}
      <span className={`tag ${p.difficulty}`}>{p.difficulty}</span>
      <ChevronRight size={16} color="#909993" />
    </Link>;
  };
  return <>
    <div className="page-heading">
      <h1>{roadmap ? "Roadmap" : "Solutions"}</h1><AddProblem />
    </div>
    <div className="library">
      <div className="library-tools">
        {roadmap ? <p>NeetCode 150 <span>{catalog.filter(solved).length} / 150 solved</span></p>
          : <p>{problems.length} tracked problems</p>}
        <label><Search size={17} /><Input type="search" placeholder="Search by title or URL" aria-label="Filter problems"
          value={query} onChange={e => setQuery(e.target.value)} /></label>
      </div>
      {results.length === 0 ? <div className="panel empty">
        <p>{query ? "No matching problems." : "Rate an attempt or save your first solution to see it here."}</p>
        <AddProblem query={problemSlug(query) ? query : ""} />
      </div> : roadmap ? topics.map((topic, i) => {
        const group = results.filter(p => p.topic === topic);
        const all = catalog.filter(p => p.topic === topic);
        return <details key={`${topic}-${!!query}`} className="panel" open={!!query || i === 0}>
          <summary>{topic}<span>{all.filter(solved).length} / {all.length}</span><ChevronDown size={18} /></summary>
          {group.map(row)}
        </details>;
      }) : <div className="panel">{results.map(row)}</div>}
    </div>
  </>;
}
