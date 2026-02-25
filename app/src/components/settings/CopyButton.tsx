"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex flex-shrink-0 items-center gap-1 rounded border border-[var(--border)] bg-[var(--interactive-default)] px-2 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
      title="Salin API Key"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-[var(--tone-positive)]" />
          <span className="text-[var(--tone-positive)]">Disalin</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>Salin</span>
        </>
      )}
    </button>
  );
}
