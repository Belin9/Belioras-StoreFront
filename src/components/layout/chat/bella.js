/* Bella: her settings, what she remembers on this device, and askBella() */

export const TONES = [
  { id: "playful", label: "Playful", text: "A light, charming line now and then." },
  { id: "balanced", label: "Balanced", text: "Warm, with a touch of wit." },
  { id: "straight", label: "Straight", text: "Friendly and to the point, no jokes." },
];

export const BELLA_DEFAULTS = {
  enabled: true,
  name: "Bella",
  greeting: "Hello, I'm Bella. Ask me about shipping, returns or sizing, or tell me what you're looking for.",
  tone: "balanced",
  chips: ["Help me find a wig", "Which size should I choose?", "How long does shipping take?", "How do returns work?"],
};

/**
 * Bella as set in Dashboard › Bella (`settings.assistant`), each field falling
 * back to her defaults, so a half-filled or missing section still works.
 */
export function bellaSettings(settings) {
  const s = settings?.assistant ?? {};
  return {
    enabled: s.enabled !== false,
    name: String(s.name ?? "").trim() || BELLA_DEFAULTS.name,
    greeting: String(s.greeting ?? "").trim() || BELLA_DEFAULTS.greeting,
    tone: TONES.some((t) => t.id === s.tone) ? s.tone : BELLA_DEFAULTS.tone,
    chips: Array.isArray(s.chips) ? s.chips.filter((c) => typeof c === "string" && c.trim()).slice(0, 6) : BELLA_DEFAULTS.chips,
  };
}

/* Memory: only her name, her size and the piece she last looked at, on this device */

const MEMORY_KEY = "belioras:bella";

export function readMemory() {
  try {
    const saved = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

export function remember(patch) {
  const next = { ...readMemory(), ...patch };
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: remembered for this visit only.
  }
  return next;
}

/** "Forget me": clears her name, size and last piece from this device. */
export function forgetMemory() {
  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch {
    // Nothing stored to clear.
  }
}

/** Her greeting, personal once she has said her name. */
export function greetingFor(bella, memory) {
  return memory?.name ? `Welcome back, ${memory.name}. What can I help you find today?` : bella.greeting;
}

/* askBella("…"): opens the chat from any page, optionally with a question sent */

const EVENT = "belioras:ask-bella";

export function askBella(question = "") {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { question } }));
}

export function onAskBella(handler) {
  const listener = (e) => handler(e.detail?.question ?? "");
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
