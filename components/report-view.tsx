"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { percentileLabel, TONE_LABEL, type Report } from "@/lib/types";
import { BurnCard } from "./burn-card";
import { RecruiterScan } from "./recruiter-scan";
import { ShareBar } from "./share-bar";
import { DeleteRoast } from "./delete-roast";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const SUBS = [
  { key: "impact", label: "Impact", max: 30 },
  { key: "specificity", label: "Specificity", max: 20 },
  { key: "clarity", label: "Clarity", max: 20 },
  { key: "ats", label: "ATS", max: 20 },
  { key: "credibility", label: "Credibility", max: 10 },
] as const;

function dateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function ReportView({ report }: { report: Report }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplay(report.score);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const duration = 1150;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(report.score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [report.score]);

  return (
    <>
      <article className="paper report-paper">
        <div className="paper-inner">
          <div className="report-top">
            <span>Roast Report · #{report.slug.slice(-4).toUpperCase()}</span>
            <span>
              {report.meta.name}
              {report.meta.role ? ` · ${report.meta.role}` : ""} · {dateLabel(report.createdAt)}
            </span>
          </div>

          <div className="report-hero">
            <div>
              <div className="score-wrap">
                <div className="score-num">{display}</div>
                <div className="score-den">/100</div>
              </div>
              <div className="percentile">
                {percentileLabel(report.score, report.percentile)}
              </div>
            </div>
            <div className="grade-stamp" aria-label={`Grade ${report.grade}`}>
              {report.grade}
              <span>Roasted</span>
            </div>
          </div>

          <div className="report-headline">{report.headline}</div>
          <p className="report-verdict">
            <em>&ldquo;{report.verdict}&rdquo;</em>
          </p>

          <div className="subscores">
            {SUBS.map((s) => {
              const value = report.subscores[s.key];
              return (
                <div key={s.key}>
                  <div className="subscore-label">{s.label}</div>
                  <div className="subscore-val">
                    {value}
                    <span>/{s.max}</span>
                  </div>
                  <div className="bar">
                    <i
                      style={
                        { "--w": `${(value / s.max) * 100}%` } as CSSProperties
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {report.flags.length > 0 ? (
            <div className="flags-row" aria-label="Detected resume flags">
              {report.flags.map((f) => (
                <span key={f.id} className={`flag-pill ${f.severity}`}>
                  {f.label}
                  <b>{f.count}</b>
                </span>
              ))}
            </div>
          ) : null}

          <div className="block-title">
            <h2>The receipts</h2>
            <span>
              {report.burns.length} burns · {TONE_LABEL[report.tone] ?? report.tone}
            </span>
          </div>

          {report.burns.map((burn) => (
            <BurnCard key={burn.id} burn={burn} />
          ))}

          <div className="block-title">
            <h2>Top 5 fixes</h2>
            <span>Do these today</span>
          </div>

          <ol className="fixes-list">
            {report.fixes.map((fix, i) => (
              <li key={i}>{fix}</li>
            ))}
          </ol>
        </div>
      </article>

      <RecruiterScan lines={report.scan} />
      <ShareBar report={report} />

      <div className="report-foot">
        <span>
          {report.meta.words} words · {report.meta.pages} page
          {report.meta.pages > 1 ? "s" : ""} ·{" "}
          {report.source === "ai" ? "AI-written" : "Heuristic engine"}
        </span>
        <DeleteRoast slug={report.slug} />
      </div>
    </>
  );
}
