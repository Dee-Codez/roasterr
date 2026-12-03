"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getDeleteToken, removeHistory } from "@/lib/history";

export function DeleteRoast({ slug }: { slug: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(getDeleteToken(slug));
  }, [slug]);

  if (!token) return null;

  async function remove() {
    if (busy || !token) return;
    const ok = window.confirm(
      "Delete this roast and the stored report? The link will stop working. This can't be undone.",
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/roast/${slug}`, {
        method: "DELETE",
        headers: { "x-delete-token": token },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Delete failed.");
      }
      removeHistory(slug);
      router.push("/");
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  return (
    <span className="delete-wrap">
      {error ? <span className="delete-error">{error}</span> : null}
      <button type="button" className="link-danger" onClick={remove} disabled={busy}>
        {busy ? "Deleting…" : "Delete this roast"}
      </button>
    </span>
  );
}
