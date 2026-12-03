import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { describe, it } from "node:test";
import { analyze, hasMetric } from "../lib/analyze";
import { hasContactDetails, redact, squash } from "../lib/ai";
import { buildReport } from "../lib/report";
import {
  getReport,
  hashDeleteToken,
  saveReport,
  verifyAndDeleteReport,
} from "../lib/store";
import { percentileLabel } from "../lib/types";

describe("hasMetric", () => {
  it("detects percentages, currencies, and single-digit unit metrics", () => {
    assert.equal(hasMetric("Cut API latency by 42%"), true);
    assert.equal(hasMetric("Saved €120k annually"), true);
    assert.equal(hasMetric("Processed ₹50,000 in daily volume"), true);
    assert.equal(hasMetric("Mentored 5 engineers across 2 teams"), true);
    assert.equal(hasMetric("Delivered 3+ major releases"), true);
  });

  it("ignores years and software version numbers", () => {
    assert.equal(hasMetric("Worked with Python 3.11 and Node 20.10"), false);
    assert.equal(hasMetric("Maintained ISO 9001 compliance in 2024"), false);
    assert.equal(hasMetric("Upgraded internal service to v2.14.0"), false);
  });
});

describe("analyze", () => {
  it("joins wrapped PDF bullet continuation lines instead of dropping metrics", () => {
    const resume = `JANE DOE
Senior Backend Engineer
jane@example.com | 555-123-4567 | linkedin.com/in/janedoe

## Experience
Staff Engineer, Acme | 2022 - Present
• Rebuilt the checkout ingestion pipeline in Go and Kafka
and reduced p95 latency by 45% across 12 services.
• Automated database failovers across 3 regions, cutting downtime by 80%.

1. Skills
Go, Kafka, PostgreSQL, Kubernetes, Terraform`;

    const result = analyze(resume, "savage", { pages: 1 });
    assert.equal(result.meta.pages, 1);
    const metricsFlag = result.flags.find((f) => f.id === "metrics");
    assert.equal(metricsFlag, undefined);
    assert.ok(result.subscores.impact >= 24);
  });

  it("does not triple-penalize overlapping buzzword/cliche/vague phrases", () => {
    const baseText = `ALEX SMITH
Software Engineer
alex@example.com | 555-222-3333

EXPERIENCE
Engineer, Beta Corp | 2021 - Present
• Shipped payment webhooks processing 50k events per day.
• Reduced build times by 35% for 12 engineers.

SKILLS
TypeScript, Node.js, PostgreSQL`;

    const withOnePhrase = baseText.replace(
      "Software Engineer",
      "Results-driven Software Engineer",
    );

    const clean = analyze(baseText, "savage");
    const single = analyze(withOnePhrase, "savage");

    // Specificity should drop by ~2-3 points for one phrase, not 5.6+.
    const drop = clean.subscores.specificity - single.subscores.specificity;
    assert.ok(drop >= 2 && drop <= 3, `expected 2-3 point drop, got ${drop}`);
  });
});

describe("AI privacy redaction & Unicode normalization", () => {
  it("redacts emails, https links, schemeless social/portfolio links, and phones", () => {
    const input =
      "Jane Doe | jane.doe@mail.com | +1 (415) 555-0199 | linkedin.com/in/janedoe | github.com/janedoe | www.janedoe.dev | https://janedoe.io/work";
    const out = redact(input);
    assert.ok(!out.includes("jane.doe@mail.com"));
    assert.ok(!out.includes("555-0199"));
    assert.ok(!out.includes("linkedin.com/in/janedoe"));
    assert.ok(!out.includes("github.com/janedoe"));
    assert.ok(!out.includes("www.janedoe.dev"));
    assert.ok(!out.includes("https://janedoe.io/work"));
    assert.equal(hasContactDetails("github.com/janedoe"), true);
  });

  it("preserves Unicode letters in squash", () => {
    assert.equal(
      squash("Développé le système de résumé"),
      "développé le système de résumé",
    );
  });
});

describe("store delete authorization & percentile copy", () => {
  it("requires a valid deleteToken and strips _deleteHash from public reads", async () => {
    const prevDb = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    const slug = `test-${randomBytes(4).toString("hex")}`;
    const token = randomBytes(16).toString("hex");
    const report = buildReport({
      slug,
      text: `TEST USER
Engineer
test@example.com | 555-111-2222

EXPERIENCE
Engineer, TestCo | 2022 - Present
• Built APIs handling 10k requests per minute.
• Cut deploy time by 50%.

SKILLS
TypeScript, Postgres`,
      tone: "savage",
    });

    try {
      await saveReport(report, hashDeleteToken(token));

      const fetched = await getReport(slug);
      assert.ok(fetched);
      assert.equal(
        "_deleteHash" in (fetched.meta as unknown as Record<string, unknown>),
        false,
      );

      assert.equal(await verifyAndDeleteReport(slug, "wrong-token"), "forbidden");
      assert.ok(await getReport(slug));

      assert.equal(await verifyAndDeleteReport(slug, token), "deleted");
      assert.equal(await getReport(slug), null);
    } finally {
      if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    }
  });

  it("formats percentile copy positively for high scores", () => {
    assert.equal(percentileLabel(85, 20), "Better than 80% of resumes");
    assert.equal(percentileLabel(45, 66), "Worse than 66% of resumes");
  });
});
