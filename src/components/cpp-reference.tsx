"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Sparkles } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import {
  approachOptionLabel, buildApproachOptions, interviewWhy, type CppExample,
} from "@/lib/cpp";
import { Button } from "@/components/ui/button";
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

export function CppReference({
  example,
  topic,
  approachKey,
}: {
  example: CppExample;
  title: string;
  topic?: string | null;
  approachKey: string;
}) {
  const rows = buildApproachOptions(example);
  const selected = rows.find(row => row.key === approachKey) ?? rows[0];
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

        <p className={styles.approachMeta} aria-label={approachOptionLabel(selected)}>
          {selected.pattern && <span className={styles.pattern}>{selected.pattern}</span>}
          <span>{selected.time}</span>
          <span>{selected.space}</span>
          {selected.best && <span className={styles.bestPattern}><Sparkles size={12} /> Best</span>}
        </p>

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
