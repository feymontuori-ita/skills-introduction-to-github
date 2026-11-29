// T · O · D · A · Y progress: Tune in, Observe, Decide, Act, Your evidence.
const STEPS = [
  { l: "T", name: "Tune in" },
  { l: "O", name: "Observe" },
  { l: "D", name: "Decide" },
  { l: "A", name: "Act" },
  { l: "Y", name: "Your evidence" },
];

export function TodayLetters({ at }: { at: number }) {
  return (
    <ol className="flex items-center gap-3" aria-label={`Step ${at + 1} of 5: ${STEPS[at].name}`}>
      {STEPS.map((s, i) => (
        <li key={s.l} className="flex items-center gap-3">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full font-serif text-lg ${
              i < at ? "bg-marigold text-on-marigold" : i === at ? "border border-brand text-brand" : "text-muted"
            }`}
            aria-current={i === at ? "step" : undefined}
          >
            {s.l}
          </span>
          {i < STEPS.length - 1 && <span className="text-muted" aria-hidden>·</span>}
        </li>
      ))}
    </ol>
  );
}
