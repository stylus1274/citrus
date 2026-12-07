"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./traffic.module.css";

export function DeleteSubmission({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/traffic/submissions/${id}/`, { method: "DELETE", cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Could not delete this submission.");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this submission.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={styles.deleteSubmission}>
    {!confirming ? <button type="button" onClick={() => setConfirming(true)}>Delete submission</button> : <>
      <p>Delete {name}&apos;s submission permanently? The email already sent to your team will remain in your inbox.</p>
      <div className={styles.deleteActions}>
        <button type="button" className={styles.deleteConfirm} onClick={remove} disabled={busy}>{busy ? "Deleting..." : "Yes, delete"}</button>
        <button type="button" onClick={() => { setConfirming(false); setError(""); }} disabled={busy}>Cancel</button>
      </div>
    </>}
    {error && <p role="alert" className={styles.deleteError}>{error}</p>}
  </div>;
}
