"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Sparkles } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import {
  approachOptionLabel, approachTriggerLabel, buildApproachOptions, interviewWhy, type ApproachOption, type CppExample,
} from "@/lib/cpp";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import styles from "./problem.module.css";

const githubBase = "https://github.com/neetcode-gh/leetcode/blob/main/cpp/";

function highlight(tokens: Prism.TokenStream): ReactNode {
  if (typeof tokens === "string") return tokens;
  if (Array.isArray(tokens)) return tokens.map((token, i) =>
    typeof token === "string" ? token : <span key={i} data-token={token.type}>{highlight(token.content)}</span>
  );
  return highlight([tokens]);
}

const CppCode = memo(function CppCode({ code }: { code: string }) {
  return <code>{highlight(Prism.tokenize(code, Prism.languages.cpp))}</code>;
});

function CodeBlock({ code, label }: { code: string; label: string }) {
  const block = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState<"Copy" | "Copied" | "Selected">("Copy");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      if (block.current) {
        window.getSelection()?.selectAllChildren(block.current);
        setStatus("Selected");
      }
    }
  }
  return <>
    <div className={styles.codeHeader}>
      <span>{label} · C++23</span>
      <Button variant="ghost" size="sm" onClick={copyCode} onBlur={() => setStatus("Copy")}>
        {status === "Copied" ? <Check /> : <Copy />}<span aria-live="polite">{status}</span>
      </Button>
    </div>
    <pre ref={block} tabIndex={0} aria-label={`${label} C++ code`} className={styles.exampleCode}>
      <CppCode code={code} />
    </pre>
  </>;
}

function Complexity({ time, space }: { time: string; space: string }) {
  return (
    <dl className={styles.complexity}>
      <div>
        <dt>Time</dt>
        <dd><code>{time}</code></dd>
      </div>
      <div>
        <dt>Space</dt>
        <dd><code>{space}</code></dd>
      </div>
    </dl>
  );
}

function ApproachDetail({
  selected,
  sources,
}: {
  selected: ApproachOption;
  sources?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(selected);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      setShown(selected);
      const id = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(id);
    }
    setOpen(false);
    const timer = window.setTimeout(() => {
      setShown(selected);
      requestAnimationFrame(() => setOpen(true));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [selected]);

  const summary = shown.summary?.trim()
    || (shown.pattern
      ? `${shown.pattern} approach — compare the code on the right with the interview pick.`
      : "Compare this approach with the interview pick on the right.");

  return (
    <div
      className={`${styles.approachSlide}${open ? ` ${styles.approachSlideOpen}` : ""}`}
      aria-live="polite"
    >
      <div className={styles.approachSlideInner}>
        <div className={styles.howItWorks}>
          <h3>How it works</h3>
          <p>{summary}</p>
        </div>
        <Complexity time={shown.time} space={shown.space} />
        <p className={styles.approachMeta} aria-label={approachOptionLabel(shown)}>
          {shown.pattern && <span className={styles.pattern}>{shown.pattern}</span>}
          {shown.best && <span className={styles.bestPattern}><Sparkles size={12} /> Best</span>}
        </p>
        {shown.key === "interview" && sources && sources.length > 0 && (
          <p className={styles.sourceTags}>
            Sources: {sources.map(tag => tag.replace(/-/g, " ")).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

export function CppReference({
  example,
  topic,
  approachKey,
  onApproachChange,
}: {
  example: CppExample;
  title: string;
  topic?: string | null;
  approachKey: string;
  onApproachChange: (key: string) => void;
}) {
  const rows = buildApproachOptions(example);
  const selected = rows.find(row => row.key === approachKey) ?? rows[0];
  const best = rows.find(row => row.best) ?? rows[rows.length - 1];
  const why = interviewWhy(example);
  const siteUrl = example.neetcode.url ?? `https://neetcode.io/solutions/${example.neetcode.file.slice(5, -4)}`;
  const [codeVisible, setCodeVisible] = useState(true);
  useEffect(() => {
    setCodeVisible(false);
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setCodeVisible(true));
    });
    return () => cancelAnimationFrame(id);
  }, [selected.key]);

  return (
    <div className={styles.exampleWorkspace}>
      <aside className={styles.exampleSidebar}>
        <div className={styles.approachSelect}>
          <label htmlFor="cpp-approach">Approach</label>
          <Select
            value={selected.key}
            onValueChange={value => {
              if (value != null) onApproachChange(String(value));
            }}
          >
            <SelectTrigger
              id="cpp-approach"
              className={styles.approachTrigger}
              aria-label="Approach"
            >
              <SelectValue placeholder="Approach">
                {(value: string | null) => {
                  const row = rows.find(item => item.key === value) ?? selected;
                  return (
                    <span className={styles.approachTriggerText}>
                      <span className={styles.approachBadge}>
                        {row.best ? `${row.label} · Best` : row.label}
                      </span>
                      <span className={styles.approachName}>{row.name}</span>
                    </span>
                  );
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              align="start"
              side="bottom"
              sideOffset={6}
              alignItemWithTrigger={false}
              className={styles.approachMenu}
            >
              {rows.filter(row => row.key !== selected.key).map(row => (
                <SelectItem key={row.key} value={row.key} className={styles.approachItem}>
                  <span className={styles.approachOption}>
                    <span className={styles.approachOptionHead}>
                      <strong>{approachTriggerLabel(row)}</strong>
                      {row.pattern && row.pattern !== row.name && (
                        <span className={styles.pattern}>{row.pattern}</span>
                      )}
                    </span>
                    <span className={styles.approachOptionMeta}>
                      <span>Time {row.time}</span>
                      <span>Space {row.space}</span>
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <ApproachDetail selected={selected} sources={example.sources} />

        {approachKey === "interview" && (
          <div className={styles.whyPick} role="note">
            <h3>{why.headline}</h3>
            <ul>
              {why.reasons.map(reason => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        {(topic || best?.pattern) && (
          <p className={styles.bestLine} role="status">
            {topic && (
              <>
                <strong>Roadmap:</strong> {topic}
                {best?.pattern && <span> · </span>}
              </>
            )}
            {best?.pattern && (
              <>
                <strong>NeetCode Best:</strong> {best.pattern}
                {example.pattern === best.pattern && <span> · same family as interview</span>}
              </>
            )}
          </p>
        )}

        <div className={styles.sourceLinks}>
          <a href={siteUrl} target="_blank" rel="noopener noreferrer">
            NeetCode.io <ArrowUpRight size={13} />
          </a>
          <a href={githubBase + example.neetcode.file} target="_blank" rel="noopener noreferrer">
            GitHub <ArrowUpRight size={13} />
          </a>
          <a href="/neetcode-license.txt" target="_blank" rel="noopener noreferrer">MIT</a>
        </div>
      </aside>

      <div className={`${styles.exampleCodePane}${codeVisible ? ` ${styles.codePaneOpen}` : ""}`}>
        <CodeBlock
          key={selected.key}
          code={selected.code}
          label={selected.key === "interview"
            ? `Interview pick · ${selected.name}`
            : selected.best
              ? `Best · ${selected.name}`
              : `${selected.label} · ${selected.name}`}
        />
      </div>
    </div>
  );
}
