"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, ChevronDown, ChevronRight, Pin, Search } from "lucide-react";
import { useState } from "react";
import { catalog, problemSlug, search } from "@/lib/catalog";
import type { Summary, Problem } from "@/lib/types";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { AddProblem } from "./workspace";

export function Library({ problems, roadmap = false }: { problems: Summary[]; roadmap?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tracked = new Map(problems.map(p => [p.slug, p]));
  const solved = (p: Problem) => tracked.get(p.slug)?.solved;
  const items = roadmap ? catalog : problems.slice().sort((a,b) =>
    (b.lastAttempt ?? "").localeCompare(a.lastAttempt ?? ""));
  const results = search(query, items);
  const catalogTopics = Array.from(new Set(catalog.map(p => p.topic)));
  const resultTopics = new Set(results.map(p => p.topic));
  const topics = [
    ...catalogTopics.filter(topic => resultTopics.has(topic)),
    ...Array.from(resultTopics).filter(topic => !catalogTopics.includes(topic)),
  ];
  const markable = results.filter(p => !solved(p));

  function toggle(slug: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function toggleTopic(group: Problem[]) {
    const open = group.filter(p => !solved(p));
    setSelected(prev => {
      const next = new Set(prev);
      const allOn = open.every(p => next.has(p.slug));
      for (const p of open) {
        if (allOn) next.delete(p.slug);
        else next.add(p.slug);
      }
      return next;
    });
  }

  async function markKnown() {
    if (!selected.size || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/problems/known", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slugs: Array.from(selected) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "Could not mark these as known.");
      }
      setSelected(new Set());
      setPicking(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not mark these as known.");
    } finally {
      setBusy(false);
    }
  }

  const row = (p: Problem) => {
    const saved = tracked.get(p.slug);
    const versions = saved?.versions || 0;
    const isSolved = !!solved(p);
    const checked = selected.has(p.slug);
    if (picking && roadmap) {
      return <label key={p.slug} className={`library-row known-row${isSolved ? " known-disabled" : ""}`}>
        <input
          type="checkbox"
          disabled={isSolved || busy}
          checked={isSolved || checked}
          onChange={() => !isSolved && toggle(p.slug)}
          aria-label={isSolved ? `${p.title} already solved` : `Mark ${p.title} as known`}
        />
        <span>{p.title}</span>
        <span className={`tag ${p.difficulty}`}>{p.difficulty}</span>
      </label>;
    }
    return <Link prefetch={false} className="library-row" href={`/problems/${p.slug}`} key={p.slug}>
      {isSolved ? <CheckCircle2 aria-label="Solved" color="#059568" /> : <Circle aria-label="Unsolved" color="#c8cfcb" />}
      <span>{p.title}{saved && saved.status !== "active" && <span className="text-muted-foreground"> · {saved.status}</span>}</span>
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
        {roadmap && (
          <div className="known-tools">
            {!picking ? (
              <Button type="button" variant="outline" className="known-toggle" onClick={() => {
                setPicking(true);
                setSelected(new Set());
                setError(null);
              }}>
                I know these
              </Button>
            ) : (
              <>
                <Button type="button" variant="outline" className="known-toggle" disabled={busy || !markable.length}
                  onClick={() => setSelected(new Set(markable.map(p => p.slug)))}>
                  Select visible ({markable.length})
                </Button>
                <Button type="button" variant="outline" className="known-toggle" disabled={busy}
                  onClick={() => { setPicking(false); setSelected(new Set()); setError(null); }}>
                  Cancel
                </Button>
                <Button type="button" className="known-submit" disabled={busy || !selected.size} onClick={markKnown}>
                  {busy ? "Saving…" : `Mark ${selected.size || ""} as known`}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      {picking && roadmap && (
        <p className="known-hint">
          Counts toward the roadmap without using today’s study goal. First checks are spread across separate days, starting with Hards from day 7, Mediums from day 21 and Easies from day 45. Existing reviews keep their dates.
        </p>
      )}
      {error && <p className="known-error" role="alert">{error}</p>}
      {results.length === 0 ? <div className="panel empty">
        <p>{query ? "No matching problems." : "Rate an attempt or save your first solution to see it here."}</p>
        <AddProblem query={problemSlug(query) ? query : ""} />
      </div> : topics.map(topic => {
        const group = results.filter(p => p.topic === topic);
        const all = roadmap ? catalog.filter(p => p.topic === topic) : group;
        const open = group.filter(p => !solved(p));
        return <details key={`${topic}-${!!query}-${picking}`} className="panel" open={!!query || picking}>
          <summary>
            {topic}
            <span>{roadmap ? `${all.filter(solved).length} / ${all.length}` : `${group.length}`}</span>
            {roadmap && picking && open.length > 0 && (
              <button type="button" className="known-topic" disabled={busy}
                onClick={e => { e.preventDefault(); toggleTopic(group); }}>
                {open.every(p => selected.has(p.slug)) ? "Clear" : "Select"}
              </button>
            )}
            <ChevronDown size={18} />
          </summary>
          {group.map(row)}
        </details>;
      })}
    </div>
  </>;
}
