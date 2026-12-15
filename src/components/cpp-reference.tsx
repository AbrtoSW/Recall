"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Sparkles } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import { interviewWhy, type CppExample } from "@/lib/cpp";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import styles from "./problem.module.css";

const githubBase = "https://github.com/neetcode-gh/leetcode/blob/main/cpp/";

type Row = {
  key: string;
  label: string;
  name: string;
  pattern?: string;
  time: string;
  space: string;
  code: string;
  how: string;
  best?: boolean;
};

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

function buildRows(example: CppExample): Row[] {
  const approaches = example.neetcode.approaches?.length
    ? example.neetcode.approaches
    : [{
        name: example.neetcode.name,
        pattern: example.neetcode.pattern || example.neetcode.name,
        time: example.neetcode.time,
        space: example.neetcode.space,
        code: example.neetcode.code,
        best: true,
      }];
  const interviewPattern = example.pattern || bestPattern(approaches, example);
  return [
    {
      key: "interview",
      label: "Interview pick",
      name: example.name,
      pattern: interviewPattern,
      time: example.time,
      space: example.space,
      code: example.code,
      how: example.approach,
    },
    ...approaches.map((item, index) => ({
      key: `neet-${index}`,
      label: "NeetCode",
      name: item.name,
      pattern: item.pattern,
      time: item.time,
      space: item.space,
      code: item.code,
      best: item.best,
      how: item.best
        ? `NeetCode Best (${item.pattern}). ${example.neetcode.comparison}`
        : `${item.pattern} · ${item.name}. ${item.time} time, ${item.space} space.`,
    })),
  ];
}

function bestPattern(
  approaches: NonNullable<CppExample["neetcode"]["approaches"]>,
  example: CppExample,
) {
  return approaches.find(item => item.best)?.pattern
    || example.neetcode.pattern
    || undefined;
}

function optionLabel(row: Row) {
  const badges = [
    row.label,
    row.pattern && row.pattern !== row.name ? row.pattern : null,
    row.best ? "Best" : null,
  ].filter(Boolean).join(" · ");
  return `${badges}: ${row.name} (${row.time} / ${row.space})`;
}

export function CppReference({ example, topic }: {
  example: CppExample; title: string; topic?: string | null;
}) {
  const rows = buildRows(example);
  const [choice, setChoice] = useState(rows[0]?.key ?? "interview");
  const selected = rows.find(row => row.key === choice) ?? rows[0];
  const best = rows.find(row => row.best) ?? rows[rows.length - 1];
  const why = interviewWhy(example);
  const siteUrl = example.neetcode.url ?? `https://neetcode.io/solutions/${example.neetcode.file.slice(5, -4)}`;

  return (
    <div className={styles.exampleWorkspace}>
      <aside className={styles.exampleSidebar}>
        <div className={styles.whyPick} role="note">
          <h3>{why.headline}</h3>
          <ul>
            {why.reasons.map(reason => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <div className={styles.approachSelect}>
          <label htmlFor="cpp-approach">Approach</label>
          <Select
            value={choice}
            onValueChange={value => {
              if (value != null) setChoice(String(value));
            }}
          >
            <SelectTrigger id="cpp-approach" className={styles.approachTrigger} size="default">
              <SelectValue placeholder="Choose an approach">
                {(value: string | null) => {
                  const row = rows.find(item => item.key === value);
                  return row ? optionLabel(row) : "Choose an approach";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="start" className={styles.approachMenu}>
              {rows.map(row => (
                <SelectItem key={row.key} value={row.key}>
                  {optionLabel(row)}
                  {row.best ? <Sparkles className="size-3.5 text-amber-700" /> : null}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className={styles.approachMeta}>
            {selected.pattern && <span className={styles.pattern}>{selected.pattern}</span>}
            <span>{selected.time}</span>
            <span>{selected.space}</span>
            {selected.best && <span className={styles.bestPattern}><Sparkles size={12} /> Best</span>}
          </p>
        </div>

        <div className={styles.howItWorks}>
          <h3>How it works</h3>
          <p>{selected.how}</p>
        </div>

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
                <strong>Best:</strong> {best.pattern}
                {example.pattern === best.pattern && <span> · matches interview</span>}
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

      <div className={styles.exampleCodePane}>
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
