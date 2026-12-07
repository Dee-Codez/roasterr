"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Link2 } from "lucide-react";
import { reportCardUrl } from "@/lib/seo";
import type { Report } from "@/lib/types";

function XIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.9 2H22l-7.6 8.7L23.4 22h-7l-5.5-7.2L4.6 22H1.5l8.2-9.4L.6 2h7.2l5 6.6L18.9 2Zm-1.1 18h1.7L6.4 3.8H4.6L17.8 20Z" />
    </svg>
  );
}

export function ShareBar({ report }: { report: Report }) {
  const [origin, setOrigin] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
  }, []);

  const path = `/r/${report.slug}`;
  const url = `${origin}${path}`;
  const caption = `My resume scored ${report.score}/100. It called me "${report.headline}" and said: "${report.verdict}"`;

  async function copy(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNote(message);
    } catch {
      setNote("Copy failed — select the link manually.");
    }
    window.setTimeout(() => setNote(""), 2600);
  }

  const tweetHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    caption,
  )}&url=${encodeURIComponent(url || path)}`;

  return (
    <section className="share" aria-labelledby="share-title">
      <h2 id="share-title">Post the damage</h2>
      <p>The card is already sized for the timeline. You just have to be brave.</p>

      <div className="share-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={reportCardUrl(report.slug)} alt="Share card preview" loading="lazy" />
      </div>

      <div className="share-actions">
        <a
          className="btn btn-ember"
          href={reportCardUrl(report.slug, { format: "square", download: true })}
          download
        >
          <Download size={15} aria-hidden="true" /> Download card
        </a>
        <button type="button" className="btn" onClick={() => copy(caption, "Caption copied.")}>
          <Copy size={15} aria-hidden="true" /> Copy caption
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => copy(url || path, "Link copied.")}
        >
          <Link2 size={15} aria-hidden="true" /> Copy link
        </button>
        <a className="btn" href={tweetHref} target="_blank" rel="noreferrer">
          <XIcon /> Post on X
        </a>
      </div>

      <div className="share-note" aria-live="polite">
        {note}
      </div>
    </section>
  );
}
