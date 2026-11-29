"use client";
import { useStore } from "@/lib/store";

// Shown instead of the normal flow. No reframe, no commitment, no counters.
export function SafetyScreen() {
  const name = useStore((s) => s.profile?.trusted_contact_name);
  const phone = useStore((s) => s.profile?.trusted_contact_phone);
  return (
    <main className="screen justify-center">
      <p className="font-serif text-4xl leading-tight">This sounds really heavy.</p>
      <p className="mt-4 font-serif text-2xl leading-snug text-muted">You deserve a real person right now.</p>
      <div className="mt-12 flex flex-col gap-3">
        <a href="tel:988" className="btn-primary flex items-center justify-center">Call 988</a>
        <a href="sms:988" className="chip flex items-center justify-center">Text 988</a>
        {phone && (
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="chip flex items-center justify-center">
            Call {name || "someone I trust"}
          </a>
        )}
      </div>
      <p className="mt-6 text-sm text-muted">988 is the Suicide &amp; Crisis Lifeline (US). Free, 24/7. If you&apos;re in danger, call 911.</p>
      <a href="/" className="btn-quiet mt-10 self-center">Back to Today</a>
    </main>
  );
}
