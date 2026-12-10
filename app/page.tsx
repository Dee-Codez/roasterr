import Link from "next/link";
import { Flame, Quote, Wrench } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { HomeJsonLd } from "@/components/structured-data";
import { RoastStudio } from "@/components/roast-studio";
import { Ticker } from "@/components/ticker";
import { YourRoasts } from "@/components/your-roasts";
import { getSeedReports } from "@/lib/seed";
import { listRecentReports } from "@/lib/store";

export const revalidate = 30;

function shortQuote(s: string, n = 92): string {
  if (s.length <= n) return s;
  return s.slice(0, n).replace(/\s+\S*$/, "") + "…";
}

export default async function Home() {
  const seeds = getSeedReports();
  const recent = await listRecentReports(8);

  const items = [...recent, ...seeds]
    .flatMap((r) =>
      r.burns.slice(0, 2).map((b) => ({
        quote: shortQuote(b.quote),
        score: r.score,
        slug: r.slug,
      })),
    )
    .slice(0, 12);

  const featured = seeds[0];
  const topBurn = featured.burns[0];

  return (
    <>
      <HomeJsonLd />
      <SiteNav />

      <main>
        <section className="hero">
          <div className="hero-glow" aria-hidden="true" />
          <div className="shell hero-inner">
            <div>
              <span className="eyebrow">Your resume, but honest</span>
              <h1 className="hero-title">
                Roast my <em>resume.</em>
              </h1>
              <p className="hero-sub">
                Drop it in. Get a score out of 100, a grade you&apos;ll want to hide,
                and <strong>every lazy line quoted back to you.</strong> Twenty
                seconds. No signup.
              </p>
              <div className="hero-meta">
                <span>
                  <i className="dot" /> No signup
                </span>
                <span>PDF · DOCX · paste</span>
                <span>No mercy</span>
              </div>
            </div>

            <RoastStudio />
          </div>
        </section>

        <Ticker items={items} />

        <YourRoasts />

        <section className="section">
          <div className="shell">
            <div className="section-head">
              <span className="kicker">What you get</span>
              <h2 className="h2">
                Not a personality quiz.
                <br />
                An autopsy.
              </h2>
              <p className="lede">
                Five scores, a grade, and the exact lines that are costing you
                interviews — with the rewrite attached.
              </p>
            </div>

            <div className="cards">
              <article className="card">
                <div className="card-icon">
                  <Flame size={18} aria-hidden="true" />
                </div>
                <h3>A score you&apos;ll argue with</h3>
                <p>
                  Five sub-scores, one number, and a percentile that tells you
                  exactly how much trouble you&apos;re in.
                </p>
              </article>
              <article className="card">
                <div className="card-icon">
                  <Quote size={18} aria-hidden="true" />
                </div>
                <h3>Every burn cites its source</h3>
                <p>
                  We quote the line. Then we explain, in public, why it&apos;s a
                  crime against hiring.
                </p>
              </article>
              <article className="card">
                <div className="card-icon">
                  <Wrench size={18} aria-hidden="true" />
                </div>
                <h3>The fix, not just the joke</h3>
                <p>
                  Every burn comes with a rewrite. Screenshot the roast, use the
                  fix, come back with a better score.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="shell sample-wrap">
            <div>
              <span className="kicker">Sample roast</span>
              <h2 className="h2">&ldquo;Microsoft Word&rdquo; is not a skill.</h2>
              <p className="lede">
                Every burn quotes the line that earned it. No horoscopes, no
                &ldquo;add more metrics&rdquo; with no example.
              </p>
              <Link
                href={`/r/${featured.slug}`}
                className="btn"
                style={{ marginTop: 18 }}
              >
                Read the full roast
              </Link>
              <div className="sample-links">
                <span>More samples</span>
                {seeds.slice(1).map((s) => (
                  <Link key={s.slug} href={`/r/${s.slug}`}>
                    {s.headline}
                  </Link>
                ))}
              </div>
            </div>

            <div className="sample-card">
              <div className="paper" style={{ padding: 26 }}>
                <div className="paper-inner">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontFamily: "var(--font-mono)",
                      fontSize: 9,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: "#6f6252",
                    }}
                  >
                    <span>Roast report</span>
                    <span>#{featured.slug.slice(-4)}</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
                      <span
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontSize: 72,
                          lineHeight: 0.8,
                          letterSpacing: "-0.04em",
                        }}
                      >
                        {featured.score}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 10,
                          color: "#7b6d5c",
                          paddingBottom: 6,
                        }}
                      >
                        /100
                      </span>
                    </div>
                    <div
                      className="grade-stamp"
                      style={{
                        width: 74,
                        height: 74,
                        borderWidth: 4,
                        fontSize: 32,
                        animation: "none",
                      }}
                    >
                      {featured.grade}
                    </div>
                  </div>

                  <p
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: 20,
                      lineHeight: 1.2,
                      margin: "14px 0 12px",
                    }}
                  >
                    &ldquo;{featured.verdict}&rdquo;
                  </p>

                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 10.5,
                      lineHeight: 1.5,
                      color: "#3a3127",
                      background: "rgba(27,22,17,0.055)",
                      borderLeft: "3px solid var(--crimson)",
                      padding: "8px 10px",
                      overflowWrap: "anywhere",
                    }}
                  >
                    &ldquo;{topBurn.quote}&rdquo;
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="how" style={{ paddingTop: 0 }}>
          <div className="shell">
            <div className="section-head">
              <span className="kicker">How it works</span>
              <h2 className="h2">Twenty seconds, start to regret.</h2>
            </div>

            <div className="steps">
              <article className="step">
                <h3>Drop it in</h3>
                <p>PDF, DOCX, or paste. No signup, no email, no cover letter.</p>
              </article>
              <article className="step">
                <h3>Get the verdict</h3>
                <p>
                  Score, grade, cited burns, and the six-second recruiter scan.
                </p>
              </article>
              <article className="step">
                <h3>Post the damage</h3>
                <p>
                  A card sized for the timeline. Download it or post it in one
                  tap.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="shell">
            <div className="section-head">
              <span className="kicker">Questions</span>
              <h2 className="h2">The part where we behave.</h2>
            </div>

            <div className="faq">
              <details>
                <summary>Is this actually AI?</summary>
                <p>
                  The score is a deterministic rubric — same resume, same number.
                  The prose is written by Groq, then every quote is checked
                  against your actual text. If a line can&apos;t be verified, it
                  doesn&apos;t ship.
                </p>
              </details>
              <details>
                <summary>Do you store my resume?</summary>
                <p>
                  We never store the file, and we don&apos;t keep the full resume
                  text. We keep the generated report — score, quoted lines,
                  fixes — so your share link works, and you can delete the whole
                  roast in one click from the report page. No account required.
                </p>
              </details>
              <details>
                <summary>Is it mean?</summary>
                <p>
                  It&apos;s mean about your writing, never about you. No comments
                  on age, gender, race, nationality, religion, disability, or
                  appearance. Ever.
                </p>
              </details>
              <details>
                <summary>Is it free?</summary>
                <p>
                  Yes. Six roasts per ten minutes, no signup. That&apos;s enough
                  for you and a friend who needs to hear it.
                </p>
              </details>
              <details>
                <summary>What if I get a good score?</summary>
                <p>
                  Then post it. Someone has to balance out the timeline.
                </p>
              </details>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
