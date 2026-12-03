"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { removeHistory } from "@/lib/history";

export function DeleteRoast({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function remove() {
    if (busy) return;
    const ok = window.confirm(
      "Delete this roast and the stored report? The link will stop working. This can't be undone.",
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/roast/${slug}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      removeHistory(slug);
      router.push("/");
    } catch {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="link-danger" onClick={remove} disabled={busy}>
      {busy ? "Deleting…" : "Delete this roast"}
    </button>
  );
}
