"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";

export function RecruiterScan({ lines }: { lines: string[] }) {
  const [state, setState] = useState<"idle" | "scanning" | "done">("idle");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  function run() {
    if (state === "scanning") return;
    setState("scanning");
    timer.current = window.setTimeout(() => setState("done"), 2100);
  }

  const shown = lines.length
    ? lines
    : ["Name, title, one bullet, and a skills line. That's the whole six seconds."];

  return (
    <section className="scan-section" aria-labelledby="scan-title">
      <div className="scan-head">
        <div>
          <h2 id="scan-title">The six-second scan</h2>
          <p>What a recruiter actually reads before deciding.</p>
        </div>
        <button type="button" className="btn" onClick={run} disabled={state === "scanning"}>
          <ScanLine size={15} aria-hidden="true" />
          {state === "scanning" ? "Scanning…" : state === "done" ? "Run it again" : "Run the scan"}
        </button>
      </div>

      <div className="scan-paper">
        {state === "scanning" ? <div className="scanline" aria-hidden="true" /> : null}
        {shown.map((line, i) => (
          <div
            key={`${i}-${line.slice(0, 12)}`}
            className={`scan-line${state === "done" && i > 1 ? " dim" : ""}${
              state === "done" && i <= 1 ? " hot" : ""
            }`}
          >
            {line}
          </div>
        ))}
      </div>

      <p className="scan-verdict">
        {state === "done"
          ? "That's it. Two lines survived the six seconds."
          : "Everything on the page competes for attention. Most of it loses."}
      </p>
    </section>
  );
}
