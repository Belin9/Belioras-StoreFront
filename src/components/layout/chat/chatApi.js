/* Chat: talks to Bella's Netlify Function (netlify/functions/chat.mjs) */

const ENDPOINT = "/.netlify/functions/chat";
const TIMEOUT_MS = 15_000;

// The function accepts at most 20 turns; older ones are dropped here first.
const MAX_TURNS = 20;

// No key on the site, or no function deployed: stop asking for the rest of the visit.
let off = false;

export class ChatUnavailableError extends Error {
  constructor(kind) {
    super(kind);
    this.kind = kind; // "busy" | "unavailable" | "off"
  }
}

/**
 * Sends the conversation and what Bella knows about the shopper.
 * Returns `{ reply, products, chips, handoff, answered }`; throws
 * ChatUnavailableError when the AI can't answer, so her rules can.
 */
export async function sendChat(messages, shopper = {}) {
  if (off) throw new ChatUnavailableError("off");
  let turns = messages.slice(-MAX_TURNS).map(({ role, content }) => ({ role, content }));
  // A conversation must open with the shopper.
  while (turns.length && turns[0].role !== "user") turns = turns.slice(1);

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: turns, shopper }),
      signal: abort.signal,
    });
  } catch {
    throw new ChatUnavailableError("unavailable");
  } finally {
    clearTimeout(timer);
  }

  // A host without the function serves the page itself, not JSON.
  if ([404, 405, 503].includes(res.status) || !res.headers.get("content-type")?.includes("json")) {
    off = true;
    throw new ChatUnavailableError("off");
  }
  if (res.status === 429) throw new ChatUnavailableError("busy");
  if (!res.ok) throw new ChatUnavailableError("unavailable");

  const data = await res.json().catch(() => null);
  if (!data?.reply) throw new ChatUnavailableError("unavailable");
  return {
    reply: data.reply,
    products: Array.isArray(data.products) ? data.products : [],
    chips: Array.isArray(data.chips) ? data.chips : [],
    handoff: data.handoff === true,
    answered: data.answered !== false,
  };
}

/** wa.me wants the number as digits only, country code first. */
export function whatsappHref(number, text = "Hi Belioras, I have a question.") {
  const digits = String(number ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
