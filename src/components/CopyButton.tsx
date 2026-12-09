"use client";

import { useState } from "react";

/** Malé tlačítko „Kopírovat“ k platebním údajům. */
export default function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // schránka nedostupná – údaj je vidět, dá se opsat
        }
      }}
      aria-label={`Kopírovat ${label}`}
      className="inline-flex min-h-9 items-center rounded-md border border-line px-2.5 text-xs font-medium text-muted transition-colors duration-200 hover:bg-raised hover:text-ink"
    >
      <span aria-live="polite">{copied ? "Zkopírováno" : "Kopírovat"}</span>
    </button>
  );
}
