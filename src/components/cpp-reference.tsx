"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Circle, CircleCheck, Copy, Sparkles } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import { interviewWhy, type CppExample } from "@/lib/cpp";
import { Button } from "@/components/ui/button";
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

export function CppReference({ example, topic }: {
  example: CppExample; title: string; topic?: string | null;
}) {
  const rows = buildRows(example);
  const interviewIndex = 0;
  const [choice, setChoice] = useState(interviewIndex);
  const selected = rows[choice] ?? rows[0];
  const best = rows.find(row => row.best) ?? rows[rows.length - 1];
  const why = interviewWhy(example);
  const siteUrl = example.neetcode.url ?? `https://neetcode.io/solutions/${example.neetcode.file.slice(5, -4)}`;

  return (
    <div className={styles.exampleWorkspace}>
      <aside className={styles.exampleSidebar}>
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

        <div className={styles.whyPick} role="note">
          <h3>Why interview pick · C++23</h3>
          <p>{why}</p>
        </div>

        <p className={styles.approachLine}><strong>How it works:</strong> {example.approach}</p>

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
