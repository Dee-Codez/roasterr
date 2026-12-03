"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileText,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { pushHistory } from "@/lib/history";
import { TONE_LABEL, type Tone } from "@/lib/types";
import { RoastOverlay } from "./roast-overlay";

const TONES: Tone[] = ["mild", "savage", "nightmare"];

function prettySize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RoastStudio() {
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>("savage");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function chooseFile(f: File | null | undefined) {
    if (!f) return;
    setFile(f);
    setMode("file");
    setError("");
  }

  async function submit() {
    if (busy) return;

    if (mode === "file" && !file) {
      setError("Drop a PDF or DOCX first — or paste the text.");
      return;
    }
    if (mode === "paste" && text.trim().length < 120) {
      setError("Paste at least a few lines of your resume.");
      return;
    }

    setError("");
    setBusy(true);
    const started = Date.now();

    try {
      const body = new FormData();
      if (mode === "file" && file) body.append("file", file);
      else body.append("text", text);
      body.append("tone", tone);

      const res = await fetch("/api/roast", { method: "POST", body });
      const data = (await res.json()) as {
        slug?: string;
        error?: string;
        report?: {
          score: number;
          grade: string;
          headline: string;
          createdAt: string;
        };
      };

      if (!res.ok || !data.slug) {
        throw new Error(data.error ?? "Something went wrong. Try again.");
      }

      if (data.report) {
        pushHistory({
          slug: data.slug,
          score: data.report.score,
          grade: data.report.grade,
          headline: data.report.headline,
          at: data.report.createdAt,
        });
      }

      const wait = Math.max(0, 2100 - (Date.now() - started));
      window.setTimeout(() => router.push(`/r/${data.slug}`), wait);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <section className="studio" id="roast">
      <div className="tabs" role="tablist" aria-label="Input method">
        <button
          type="button"
          className="tab"
          role="tab"
          aria-selected={mode === "file"}
          data-active={mode === "file"}
          onClick={() => {
            setMode("file");
            setError("");
          }}
        >
          Upload
        </button>
        <button
          type="button"
          className="tab"
          role="tab"
          aria-selected={mode === "paste"}
          data-active={mode === "paste"}
          onClick={() => {
            setMode("paste");
            setError("");
          }}
        >
          Paste
        </button>
      </div>

      {mode === "file" ? (
        <>
          <div
            className={`dropzone${dragging ? " is-drag" : ""}`}
            role="button"
            tabIndex={0}
            aria-label="Upload your resume"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              chooseFile(e.dataTransfer.files?.[0]);
            }}
          >
            {file ? (
              <div className="file-chip" onClick={(e) => e.stopPropagation()}>
                <FileText size={18} aria-hidden="true" />
                <div className="grow">
                  <b>{file.name}</b>
                  <span>{prettySize(file.size)} · ready to roast</span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove file"
                  onClick={() => setFile(null)}
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <div className="dz-icon">
                  <UploadCloud size={22} aria-hidden="true" />
                </div>
                <div className="dz-title">Drop your resume here</div>
                <div className="dz-hint">PDF or DOCX · up to 5MB · or click to browse</div>
              </>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,application/pdf,text/plain"
            hidden
            onChange={(e) => chooseFile(e.target.files?.[0])}
          />
          <p className="dz-or">
            or{" "}
            <button type="button" className="linkish" onClick={() => setMode("paste")}>
              paste the text instead
            </button>
          </p>
        </>
      ) : (
        <textarea
          className="paste-area"
          aria-label="Resume text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder={"Paste your resume here.\n\nName, contact, summary, experience, skills…"}
          spellCheck={false}
        />
      )}

      <div className="tone-row">
        <span className="tone-label">Intensity</span>
        <div className="tone-chips" role="group" aria-label="Roast intensity">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              data-active={tone === t}
              aria-pressed={tone === t}
              onClick={() => setTone(t)}
            >
              {TONE_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="btn btn-ember btn-wide"
        onClick={submit}
        disabled={busy}
      >
        {busy ? (
          <>
            <Loader2 size={16} className="spin" aria-hidden="true" /> Roasting…
          </>
        ) : (
          <>
            Roast me <ArrowRight size={16} aria-hidden="true" />
          </>
        )}
      </button>

      <p className="microcopy">
        No signup. No email. No mercy. Your file is never stored.
      </p>

      {error ? <p className="form-error">{error}</p> : null}
      {busy ? <RoastOverlay /> : null}
    </section>
  );
}
