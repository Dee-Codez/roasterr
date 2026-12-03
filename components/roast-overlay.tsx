"use client";

import { useEffect, useState } from "react";

const LINES = [
  "Reading between the lines…",
  "Counting your buzzwords…",
  "Checking if “detail-oriented” appears twice…",
  "Looking for a single number…",
  "Consulting the ghost of a recruiter…",
  "Measuring the gap between “led” and “helped”…",
  "Sharpening the red pen…",
  "Preparing the stamp…",
];

export function RoastOverlay() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setI((v) => v + 1), 1250);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="overlay" role="status" aria-live="polite">
      <div className="overlay-card">
        <div className="flame" aria-hidden="true" />
        <h2 className="overlay-title">Roasting…</h2>
        <div className="status-line">{LINES[i % LINES.length]}</div>
        <div className="progress" aria-hidden="true">
          <i />
        </div>
      </div>
    </div>
  );
}
