"use client";
import { useMemo, useState } from "react";
import { TabBar } from "@/components/tab-bar";
import { DEFAULT_MANIFESTO } from "@/lib/manifesto";
import { deleteReframe, toggleFavorite, useStore, type Reframe } from "@/lib/store";

export function LibraryScreen() {
  const reframes = useStore((s) => s.reframes);
  const ready = useStore((s) => s.ready);
  const manifesto = useStore((s) => s.profile?.manifesto) || DEFAULT_MANIFESTO;
  const [q, setQ] = useState("");
  const [favs, setFavs] = useState(false);
  const [showManifesto, setShowManifesto] = useState(false);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return reframes
      .filter((r) => (favs ? r.favorite : true))
      .filter((r) =>
        !needle
          ? true
          : [r.trigger_thought, r.text, r.principle, r.next_move].some((t) => t?.toLowerCase().includes(needle)),
      );
  }, [reframes, q, favs]);

  return (
    <>
      <main className="screen pb-28">
        <h1 className="font-serif text-4xl">Library</h1>
        <p className="mt-1 text-muted">Reframes that worked. Read one, then go live.</p>

        <input
          type="search"
          inputMode="search"
          placeholder="Search a thought, a reframe…"
          aria-label="Search reframes"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="field mt-8"
        />
        <div className="mt-3 flex gap-2" role="group" aria-label="Filter">
          <button className={`chip ${!favs ? "border-brand text-brand" : ""}`} aria-pressed={!favs} onClick={() => setFavs(false)}>
            All
          </button>
          <button className={`chip ${favs ? "border-brand text-brand" : ""}`} aria-pressed={favs} onClick={() => setFavs(true)}>
            Favorites
          </button>
        </div>

        <section className="card mt-8">
          <button className="flex w-full items-center justify-between text-left" onClick={() => setShowManifesto((v) => !v)} aria-expanded={showManifesto}>
            <span className="font-serif text-2xl">My manifesto</span>
            <span className="text-sm text-muted">{showManifesto ? "Close" : "Read"}</span>
          </button>
          {showManifesto && (
            <div className="mt-4 space-y-2 font-serif text-lg leading-snug">
              {manifesto.split("\n").filter((l) => l.trim()).map((l, i) => (
                <p key={i}>{l}</p>
              ))}
              <a href="/settings" className="btn-quiet -ml-2 mt-2 inline-flex items-center text-sm">Edit in settings</a>
            </div>
          )}
        </section>

        <ul className="mt-4 space-y-4">
          {list.map((r) => (
            <ReframeCard key={r.id} r={r} />
          ))}
        </ul>
        {ready && list.length === 0 && (
          <p className="mt-10 text-center text-muted">
            {favs ? "No favorites yet. Tap Favorite on one that hits." : q ? "Nothing matches that." : "Your reframes will live here."}
          </p>
        )}
      </main>
      <TabBar />
    </>
  );
}

function ReframeCard({ r }: { r: Reframe }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="card">
      {r.trigger_thought && <p className="text-sm text-muted">&ldquo;{r.trigger_thought}&rdquo;</p>}
      <p className="mt-2 font-serif text-2xl leading-snug">{r.text}</p>
      {r.principle && <p className="mt-3 text-brand">{r.principle}</p>}
      {r.next_move && (
        <p className="mt-3 text-sm">
          <span className="uppercase tracking-[0.14em] text-muted">Next move · </span>
          {r.next_move}
          {r.next_move_minutes ? ` (${r.next_move_minutes} min)` : ""}
        </p>
      )}
      <div className="mt-4 flex items-center gap-2">
        {!confirming ? (
          <>
            <button className={`chip ${r.favorite ? "border-brand text-brand" : ""}`} aria-pressed={r.favorite} onClick={() => toggleFavorite(r.id)}>
              {r.favorite ? "Favorited" : "Favorite"}
            </button>
            <button className="btn-quiet ml-auto" onClick={() => setConfirming(true)}>Delete</button>
          </>
        ) : (
          <>
            <span className="text-sm">Delete this one?</span>
            <button className="chip ml-auto border-brand text-brand" onClick={() => deleteReframe(r.id)}>Delete</button>
            <button className="btn-quiet" onClick={() => setConfirming(false)}>Keep</button>
          </>
        )}
      </div>
    </li>
  );
}
