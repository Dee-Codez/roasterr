import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import { getReport } from "@/lib/store";
import { percentileLabel, type Report } from "@/lib/types";

export const runtime = "nodejs";

const SITE_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://roasterr.debam.in").host;
  } catch {
    return "roasterr.debam.in";
  }
})();

const FONT_PATH = path.join(process.cwd(), "assets", "InstrumentSerif-Regular.ttf");

const fontData: ArrayBuffer | null = (() => {
  try {
    const buf = fs.readFileSync(FONT_PATH);
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
})();

const SERIF = fontData ? "Instrument" : "sans-serif";

const SUB_DEFS = [
  { key: "impact", label: "IMPACT", max: 30 },
  { key: "specificity", label: "SPECIFICITY", max: 20 },
  { key: "clarity", label: "CLARITY", max: 20 },
  { key: "ats", label: "ATS", max: 20 },
  { key: "credibility", label: "CRED", max: 10 },
] as const;

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n).replace(/\s+\S*$/, "") + "…";
}

function Subscores({
  report,
  compact,
  width,
}: {
  report: Report;
  compact?: boolean;
  width?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: compact ? 18 : 20,
        width: width ?? "100%",
      }}
    >
      {SUB_DEFS.map((s) => {
        const value = report.subscores[s.key];
        const pct = Math.round((value / s.max) * 100);
        return (
          <div
            key={s.key}
            style={{ display: "flex", flexDirection: "column", flex: 1 }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                fontFamily: "monospace",
                fontSize: compact ? 11 : 13,
                letterSpacing: 1.5,
              }}
            >
              <div style={{ display: "flex", color: "#8f8578" }}>{s.label}</div>
              <div style={{ display: "flex", color: "#f4ecdd", marginLeft: 8 }}>
                {value}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                height: 4,
                background: "rgba(244,236,221,0.14)",
                marginTop: 7,
              }}
            >
              {pct > 0 ? (
                <div
                  style={{
                    display: "flex",
                    width: `${pct}%`,
                    background: "#ffb703",
                  }}
                />
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WideCard({ report }: { report: Report }) {
  const burn = report.burns[0];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0a0908",
        color: "#f4ecdd",
        padding: "52px 60px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 46,
              height: 46,
              borderRadius: 12,
              background: "linear-gradient(160deg,#ffb703,#ff4d1c)",
              color: "#1a0d06",
              fontSize: 26,
            }}
          >
            R
          </div>
          <div style={{ display: "flex", fontSize: 27, letterSpacing: -0.6, marginLeft: 14 }}>
            RoastErr
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "monospace",
            fontSize: 13,
            letterSpacing: 3,
            color: "#9c9284",
          }}
        >
          ROAST REPORT
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <div
              style={{
                display: "flex",
                fontFamily: SERIF,
                fontSize: 178,
                lineHeight: 0.8,
                letterSpacing: -6,
              }}
            >
              {String(report.score)}
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: "monospace",
                fontSize: 20,
                color: "#9c9284",
                marginLeft: 10,
                marginBottom: 14,
              }}
            >
              /100
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "monospace",
              fontSize: 14,
              letterSpacing: 2,
              color: "#ffb703",
              marginTop: 16,
            }}
          >
            {report.headline.toUpperCase()}
          </div>
          <div style={{ display: "flex", marginTop: 24 }}>
            <Subscores report={report} compact width={640} />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 150,
            height: 150,
            borderRadius: 999,
            border: "8px solid #b3131b",
            color: "#b3131b",
            fontFamily: SERIF,
            fontSize: 72,
            transform: "rotate(-10deg)",
          }}
        >
          {report.grade}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontFamily: SERIF,
            fontSize: 31,
            lineHeight: 1.18,
            maxWidth: 980,
          }}
        >
          {report.verdict}
        </div>

        {burn ? (
          <div
            style={{
              display: "flex",
              fontFamily: "monospace",
              fontSize: 13,
              color: "#8f8578",
              marginTop: 12,
              maxWidth: 980,
            }}
          >
            {`“${truncate(burn.quote, 105)}”`}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 16,
            fontFamily: "monospace",
            fontSize: 13,
            color: "#6f675d",
          }}
        >
          <div style={{ display: "flex" }}>{SITE_HOST}</div>
          <div style={{ display: "flex" }}>
            {percentileLabel(report.score, report.percentile).toLowerCase()}
          </div>
        </div>
      </div>
    </div>
  );
}

function SquareCard({ report }: { report: Report }) {
  const burn = report.burns[0];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0a0908",
        color: "#f4ecdd",
        padding: "72px 64px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(160deg,#ffb703,#ff4d1c)",
              color: "#1a0d06",
              fontSize: 32,
            }}
          >
            R
          </div>
          <div style={{ display: "flex", fontSize: 32, letterSpacing: -0.6, marginLeft: 16 }}>
            RoastErr
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "monospace",
            fontSize: 14,
            letterSpacing: 3,
            color: "#9c9284",
          }}
        >
          ROAST REPORT
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <div
            style={{
              display: "flex",
              fontFamily: SERIF,
              fontSize: 290,
              lineHeight: 0.78,
              letterSpacing: -10,
            }}
          >
            {String(report.score)}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "monospace",
              fontSize: 26,
              color: "#9c9284",
              marginLeft: 14,
              marginBottom: 22,
            }}
          >
            /100
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 22 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 180,
              height: 180,
              borderRadius: 999,
              border: "9px solid #b3131b",
              color: "#b3131b",
              fontFamily: SERIF,
              fontSize: 88,
              transform: "rotate(-10deg)",
            }}
          >
            {report.grade}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontFamily: "monospace",
            fontSize: 17,
            letterSpacing: 2,
            color: "#ffb703",
            marginTop: 28,
          }}
        >
          {report.headline.toUpperCase()}
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: SERIF,
            fontSize: 44,
            lineHeight: 1.15,
            marginTop: 34,
          }}
        >
          {report.verdict}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", marginBottom: 22 }}>
          <Subscores report={report} />
        </div>

        {burn ? (
          <div
            style={{
              display: "flex",
              fontFamily: "monospace",
              fontSize: 17,
              lineHeight: 1.5,
              color: "#a89d8d",
              marginTop: 22,
              padding: "18px 20px",
              borderLeft: "4px solid #b3131b",
              background: "rgba(244,236,221,0.05)",
            }}
          >
            {`“${truncate(burn.quote, 150)}”`}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 26,
            fontFamily: "monospace",
            fontSize: 15,
            color: "#6f675d",
          }}
        >
          <div style={{ display: "flex" }}>{SITE_HOST}</div>
          <div style={{ display: "flex" }}>
            {report.score >= 70
              ? `better than ${100 - report.percentile}%`
              : `worse than ${report.percentile}%`}
          </div>
        </div>
      </div>
    </div>
  );
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const report = await getReport(slug);

  if (!report) {
    return new Response("Not found", { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const square = searchParams.get("format") === "square";
  const download = searchParams.get("download") === "1";

  const width = square ? 1080 : 1200;
  const height = square ? 1350 : 630;

  return new ImageResponse(
    square ? <SquareCard report={report} /> : <WideCard report={report} />,
    {
      width,
      height,
      fonts: fontData
        ? [{ name: "Instrument", data: fontData, style: "normal", weight: 400 }]
        : [],
      headers: {
        "cache-control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        ...(download
          ? { "content-disposition": `attachment; filename="roasterr-${slug}.png"` }
          : {}),
      },
    },
  );
}
