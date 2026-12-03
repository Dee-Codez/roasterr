import { verifyAndDeleteReport } from "@/lib/store";
import { isSeedSlug } from "@/lib/seed";

export const runtime = "nodejs";

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;

  if (isSeedSlug(slug)) {
    return Response.json(
      { error: "Sample roasts are part of the site." },
      { status: 400 },
    );
  }

  const token = req.headers.get("x-delete-token")?.trim() ?? "";
  if (!token) {
    return Response.json(
      { error: "Missing delete token. You can only delete roasts from the browser that created them." },
      { status: 403 },
    );
  }

  const outcome = await verifyAndDeleteReport(slug, token);
  if (outcome === "not_found") {
    return Response.json({ error: "Roast not found." }, { status: 404 });
  }
  if (outcome === "forbidden") {
    return Response.json(
      { error: "Invalid delete token for this roast." },
      { status: 403 },
    );
  }

  return Response.json({ ok: true });
}
