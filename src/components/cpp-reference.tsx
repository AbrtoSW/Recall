"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { Check, Circle, CircleCheck, Copy } from "lucide-react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import type { CppExample } from "@/lib/cpp";
import { Button } from "@/components/ui/button";
import styles from "./problem.module.css";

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

function CodeBlock({ code, name }: { code: string; name: string }) {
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
      <span>C++17 · {name}</span>
      <Button variant="ghost" size="sm" onClick={copyCode} onBlur={() => setStatus("Copy")}>
        {status === "Copied" ? <Check /> : <Copy />}<span aria-live="polite">{status}</span>
      </Button>
    </div>
    <pre ref={block} tabIndex={0} aria-label="C++ reference code"><CppCode code={code} /></pre>
  </>;
}

export function CppReference({ example }: { example: CppExample }) {
  const [choice, setChoice] = useState(0);
  const options = [example, example.alternative];
  const active = options[choice];
  return <div className={styles.example}>
    <div role="group" aria-label="Choose a C++ approach" className={styles.compare}>
      <div className={styles.columns} aria-hidden="true">
        <span>Approach</span><span>Time</span><span>Space</span>
      </div>
      {options.map(({ name, time, space }, i) =>
        <Button variant="ghost" key={name} className={styles.columns}
          aria-pressed={i === choice} onClick={() => setChoice(i)}>
          <span className={styles.method}>
            {i === choice ? <CircleCheck /> : <Circle />}
            <span>{name}{i === 0 && <small>Interview pick</small>}</span>
          </span>
          <span><span className={styles.costLabel}>Time </span>{time}</span>
          <span><span className={styles.costLabel}>Space </span>{space}</span>
        </Button>
      )}
    </div>
    <p><strong>{example.name}:</strong> {example.approach}</p>
    <p><strong>Tradeoff:</strong> {example.alternative.tradeoff}</p>
    <CodeBlock key={active.name} code={active.code} name={active.name} />
  </div>;
}
