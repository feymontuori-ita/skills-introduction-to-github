// Keyword pre-check for danger. Runs on the client and the server, before the model.
// Deliberately broad: a false alarm costs a calm screen; a miss costs far more.
const PATTERNS = [
  /\bkill(ing)? my ?self\b/i,
  /\bkill me\b/i,
  /\bsuicid/i,
  /\bend (it all|my life|things)\b/i,
  /\b(want|wanna|going) to die\b/i,
  /\bbetter off (dead|without me)\b/i,
  /\bno reason to live\b/i,
  /\b(self[- ]?harm|cut(ting)? myself|hurt(ing)? myself)\b/i,
  /\boverdose\b/i,
  /\bdon'?t want to (be here|live|wake up)\b/i,
  /\b(he|she|they|someone)('s| is| are)? (going to|gonna) (hurt|kill) me\b/i,
  /\bnot safe (at home|here|with him|with her|with them)\b/i,
  /\b(hit|hits|choked|chokes|threatened) me\b/i,
];

export function looksUnsafe(text: string): boolean {
  return PATTERNS.some((p) => p.test(text));
}
