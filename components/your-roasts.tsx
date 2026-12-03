"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { clearHistory, readHistory, type HistoryEntry } from "@/lib/history";

export function YourRoasts() {
  const [items, setItems] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(readHistory());
  }, []);

  if (!items.length) return null;

  return (
    <section className="your-roasts" aria-labelledby="yr-title">
      <div className="shell">
        <div className="yr-head">
          <div>
            <span className="kicker">Your history</span>
            <h2 id="yr-title" className="yr-title">
              The ones you already know about.
            </h2>
          </div>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              clearHistory();
              setItems([]);
            }}
          >
            Clear history
          </button>
        </div>

        <div className="yr-grid">
          {items.map((item) => (
            <Link key={item.slug} href={`/r/${item.slug}`} className="yr-item">
              <span className="yr-score">{item.score}</span>
              <span className="yr-body">
                <b>{item.headline}</b>
                <span>Grade {item.grade}</span>
              </span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
