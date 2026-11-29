import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/env.server";
import { createClient } from "@/lib/supabase/server";
import { transcribe } from "@/lib/transcribe";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 20 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !isAllowedEmail(auth.user.email)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "no_audio" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "too_long" }, { status: 413 });

  try {
    const text = await transcribe(file);
    // The audio buffer goes out of scope here. Nothing is written anywhere.
    return NextResponse.json({ text });
  } catch (e) {
    const msg = (e as Error).message;
    console.warn("[transcribe] failed:", msg);
    return NextResponse.json({ error: msg === "no_key" ? "not_configured" : "failed" }, { status: 502 });
  }
}
