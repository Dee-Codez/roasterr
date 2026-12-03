"use client";

import { useState } from "react";
import type { Burn } from "@/lib/types";

const SEV_LABEL: Record<Burn["severity"], string> = {
  fatal: "Fatal",
  medium: "Medium",
  mild: "Mild",
};

export function BurnCard({ burn }: { burn: Burn }) {
  const [open, setOpen] = useState(false);

  return (
    <article className="burn">
      <div className="burn-top">
        <span className={`sev ${burn.severity}`}>{SEV_LABEL[burn.severity]}</span>
        <span className="burn-section">{burn.section}</span>
      </div>
      <blockquote className="burn-quote">&ldquo;{burn.quote}&rdquo;</blockquote>
      <p className="burn-text">{burn.burn}</p>
      <button
        type="button"
        className="fix-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide the fix" : "Show the fix"}
      </button>
      {open ? <div className="burn-fix">{burn.fix}</div> : null}
    </article>
  );
}
