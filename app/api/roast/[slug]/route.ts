import { deleteReport } from "@/lib/store";
import { isSeedSlug } from "@/lib/seed";

export const runtime = "nodejs";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;

  if (isSeedSlug(slug)) {
    return Response.json(
      { error: "Sample roasts are part of the site." },
      { status: 400 },
    );
  }

  await deleteReport(slug);
  return Response.json({ ok: true });
}
