"use client";

import { memo, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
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

export function CppReference({ example }: { example: CppExample }) {
  const block = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState<"Copy" | "Copied" | "Selected">("Copy");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(example.code);
      setStatus("Copied");
    } catch {
      if (block.current) {
        window.getSelection()?.selectAllChildren(block.current);
        setStatus("Selected");
      }
    }
  }
  return <div className={styles.example}>
    <p>{example.approach}</p>
    <div className={styles.complexity}>
      <span>Time <b>{example.time}</b></span>
      <span>Space <b>{example.space}</b></span>
    </div>
    <div className={styles.codeHeader}>
      C++17
      <Button variant="ghost" size="sm" onClick={copyCode} onBlur={() => setStatus("Copy")}>
        {status === "Copied" ? <Check /> : <Copy />}<span aria-live="polite">{status}</span>
      </Button>
    </div>
    <pre ref={block} tabIndex={0} aria-label="C++ reference code"><CppCode code={example.code} /></pre>
  </div>;
}
