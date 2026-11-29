# TODAY. — Roadmap

☐ not started · ◐ in progress · ☑ done

## Phase 1 (build order — one step at a time, verify at each checkpoint)

- ☑ **1. Skeleton:** Next.js + Tailwind + design tokens + PWA manifest + Supabase auth locked to my email.
  *Checkpoint: I can install it to my home screen and log in.* — verified on a mock Supabase in an iPhone viewport. Supabase project + schema + email lock live; deployed to Vercel (production). Fey signed in on her iPhone. ✅
- ◐ **2. Today screen + Library + 60-second reset** with seeded loops and reframes. No AI. *Checkpoint: works fully offline after first load.* — built + deployed; 17/17 mock e2e checks pass on iPhone viewport incl. offline screens and offline→online sync. ⏳ waiting on Fey's phone test.
- ☐ **3. Text → coach → reframe card → commitment.** *Checkpoint: typed thought to scheduled commitment < 90s; Zod fallback tested.*
- ☐ **4. Voice capture + transcription.** *Checkpoint: iOS Safari + installed PWA; mic denial handled.*
- ☐ **5. Reminders (Web Push + cron) + Done / Smaller / Reschedule + miss flow.** *Checkpoint: locked phone notified discreetly.*
- ☐ **6. Evidence numbers + completion moments + repeat-loop rule.**
- ☐ **7. Safety flow.** *Checkpoint: test inputs trigger it; normal flow fully skipped.*

Then: **pause the build. Use TODAY. for 7 days.**

## Phase 2 (only after 7 days of use — one feature at a time, chosen from what I actually used)
- ☐ Growth tab with editable weekly self-trust targets (starting targets, never grades)
- ☐ Act tab for all commitments
- ☐ Morning + evening check-ins (2 min, voice)
- ☐ Weekly "what changed" recap
- ☐ Loop insights (observations, not conclusions)
- ☐ Editable personal principles

## Phase 3
- ☐ Decision log
- ☐ "Should I say this now?" conversation check
- ☐ Optional streaks
- ☐ Import insights from FEY OS / ChatGPT exports

## Later (requests parked to protect scope)
- Custom domain for the app (only if it becomes more than a personal tool; a standard ~$12/yr domain is enough)

## Session log
- **2026-11-29:** Step 2 built: offline-first store + outbox sync, seeded loops/reframes, Today (principle, 60-second reset, commitments with Done/Smaller/Reschedule, evidence), Library (search/favorites/delete/manifesto), morning page (day starts 4am), Settings (manifesto, sign out). Tabs are Today · Library until the Reset tab ships in step 3.
- **2026-11-29:** Connected Supabase + Vercel. Applied migration, locked sign-ups, created Vercel project `today-app` with env vars, deployed by direct upload (Vercel isn't linked to GitHub, so deploys are pushed by Claude, not on git push).
- **2026-11-26:** Step 1 built. Auth = email magic link + 6-digit code (code needed because iOS opens links in Safari, not the installed app). Sign-ups locked in 3 places. Full Phase 1 schema + RLS migrated up front.
