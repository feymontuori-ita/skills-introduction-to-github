"use client";
import { useEffect, useState } from "react";
import { DEFAULT_MANIFESTO } from "@/lib/manifesto";
import { clearLocal, setManifesto, useStore } from "@/lib/store";

export function SettingsScreen() {
  const saved = useStore((s) => s.profile?.manifesto) || DEFAULT_MANIFESTO;
  const ready = useStore((s) => s.ready);
  const [draft, setDraft] = useState(saved);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => setDraft(saved), [saved]);

  async function signOut() {
    clearLocal();
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {}
    const f = document.createElement("form");
    f.method = "post";
    f.action = "/auth/signout";
    document.body.appendChild(f);
    f.submit();
  }

  return (
    <main className="screen">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl">Settings</h1>
        <a href="/" className="btn-quiet -mr-2 flex items-center">Done</a>
      </div>

      <section className="mt-10">
        <label htmlFor="manifesto" className="text-xs uppercase tracking-[0.2em] text-muted">
          Morning page (my manifesto)
        </label>
        <textarea
          id="manifesto"
          className="field mt-3 min-h-96 py-3 font-serif text-lg leading-snug"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setStatus(null);
          }}
        />
        <div className="mt-3 flex items-center gap-2">
          <button
            className="btn-primary flex-1"
            disabled={!ready || draft === saved}
            onClick={() => {
              setManifesto(draft);
              setStatus("Saved.");
            }}
          >
            Save
          </button>
          <button className="btn-quiet" onClick={() => setDraft(DEFAULT_MANIFESTO)}>
            Reset to original
          </button>
        </div>
        {status && <p className="mt-2 text-sm" role="status">{status}</p>}
      </section>

      <div className="flex-1" />
      <button className="btn-quiet mt-16 self-center" onClick={signOut}>
        Sign out
      </button>
      <p className="mt-6 text-center text-xs text-muted">A personal self-coaching tool. Not therapy or medical care.</p>
    </main>
  );
}
