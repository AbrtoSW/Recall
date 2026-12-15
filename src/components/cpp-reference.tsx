"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Circle, CircleCheck, Columns2, Copy, Sparkles } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import type { CppExample } from "@/lib/cpp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
    <pre ref={block} tabIndex={0} aria-label={`${label} C++ code`}><CppCode code={code} /></pre>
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

export function CppReference({ example, title, topic }: {
  example: CppExample; title: string; topic?: string | null;
}) {
  const rows = buildRows(example);
  const bestIndex = Math.max(0, rows.findIndex(row => row.best));
  const [choice, setChoice] = useState(bestIndex);
  const selected = rows[choice] ?? rows[0];
  const best = rows.find(row => row.best) ?? rows[rows.length - 1];
  const siteUrl = example.neetcode.url ?? `https://neetcode.io/solutions/${example.neetcode.file.slice(5, -4)}`;
  const attribution = <div className={styles.sourceLinks}>
    <a href={siteUrl} target="_blank" rel="noopener noreferrer">
      NeetCode.io solution <ArrowUpRight size={13} />
    </a>
    <a href={githubBase + example.neetcode.file} target="_blank" rel="noopener noreferrer">
      GitHub C++ mirror <ArrowUpRight size={13} />
    </a>
    <a href="/neetcode-license.txt" target="_blank" rel="noopener noreferrer">MIT license</a>
  </div>;

  return <div className={styles.example}>
    <div role="group" aria-label="Choose a C++ approach" className={styles.compare}>
      <div className={styles.columns} aria-hidden="true">
        <span>Approach</span><span>Time</span><span>Space</span>
      </div>
      {rows.map((row, i) =>
        <Button variant="ghost" key={row.key} className={styles.columns}
          aria-pressed={i === choice} onClick={() => setChoice(i)}>
          <span className={styles.method}>
            {i === choice ? <CircleCheck /> : <Circle />}
            <span>
              {row.label}
              <small>
                {row.pattern && <span className={styles.pattern}>{row.pattern}</span>}
                {row.name}
                {row.best && <span className={styles.bestPattern}><Sparkles size={12} /> Best</span>}
              </small>
            </span>
          </span>
          <span><span className={styles.costLabel}>Time </span>{row.time}</span>
          <span><span className={styles.costLabel}>Space </span>{row.space}</span>
        </Button>
      )}
    </div>
    <p><strong>Interview pick:</strong> {example.approach}</p>
    <p><strong>Comparison:</strong> {example.neetcode.comparison}</p>
    {(topic || best?.pattern) && (
      <p className={styles.bestLine} role="status">
        {topic && (
          <>
            <strong>Roadmap topic:</strong> {topic}
            {best?.pattern && <span> · </span>}
          </>
        )}
        {best?.pattern && (
          <>
            <strong>Best approach:</strong> {best.pattern}
            {best.name && best.name !== best.pattern && <span> · {best.name}</span>}
            {example.pattern === best.pattern && (
              <span> · Interview pick matches Best</span>
            )}
          </>
        )}
      </p>
    )}
    <div className={`${styles.row} ${styles.compareTools}`}>
      {attribution}
      <Dialog>
        <DialogTrigger render={<Button variant="outline" size="sm" />}>
          <Columns2 /> Compare code
        </DialogTrigger>
        <DialogContent className={styles.comparisonDialog}>
          <DialogTitle className="pr-8">{title} · C++23</DialogTitle>
          <DialogDescription>{example.neetcode.comparison}</DialogDescription>
          <div className={styles.sideBySide}>
            <div className={styles.example}>
              <strong>Interview pick · {example.name}</strong>
              <div className={styles.costs}>Time: {example.time} · Space: {example.space}</div>
              <CodeBlock code={example.code} label="Interview pick" />
            </div>
            <div className={styles.example}>
              <strong>Best · {best.name}</strong>
              <div className={styles.costs}>
                Pattern: {best.pattern} · Time: {best.time} · Space: {best.space}
              </div>
              <CodeBlock code={best.code} label="Best NeetCode" />
            </div>
          </div>
          {attribution}
        </DialogContent>
      </Dialog>
    </div>
    <CodeBlock
      key={selected.key}
      code={selected.code}
      label={selected.best ? `Best · ${selected.name}` : `${selected.label} · ${selected.name}`}
    />
  </div>;
}
