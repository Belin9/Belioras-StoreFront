/* Netlify Function: Bella, the Belioras shopping assistant
 *
 * POST /.netlify/functions/chat
 *   { messages: [{ role: "user"|"assistant", content }], shopper?: { name, size, lastProduct } }
 *   -> { reply, products: [{ name, slug, price, originalPrice, image, inStock }], chips, handoff, answered }
 *
 * The AI half of Bella. The whole live catalogue goes into her instructions
 * and Gemini answers in a fixed JSON shape, so she can only show pieces that
 * really exist. Without GEMINI_API_KEY this answers 503 and the chat answers
 * from Bella's own rules in the browser (src/components/layout/chat/bellaRules.js).
 *
 * The Gemini key lives only here (GEMINI_API_KEY in Netlify's environment),
 * never in the browser. GEMINI_MODEL overrides the model without a code change.
 * The dev server serves the same handler (vite.config.js).
 */
import { ApiError, GoogleGenAI } from "@google/genai";

import { FAQ_GROUPS } from "../../src/data/faq.js";
import { BUSINESS, PAYMENT_METHODS, SHIPPING_ZONES } from "../../src/pages/legal/legalDetails.js";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MAX_MESSAGES = 20;
const MAX_CHARS = 1000;
const SHOP_TTL_MS = 5 * 60 * 1000;

const TONES = {
  playful: "Show some charm: a light, playful line now and then.",
  balanced: "A touch of warmth and wit now and then.",
  straight: "Friendly and to the point, no jokes.",
};

/* The live shop, read from the public API and kept for five minutes per instance */

let shop = null;
let shopAt = 0;

async function get(origin, path) {
  const res = await fetch(`${origin}/api/v1/storefront/${path}`, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  const body = await res.json();
  return body?.data ?? body;
}

const euro = (n) => `€${Number(n).toFixed(2).replace(/\.00$/, "")}`;
const words = (tag) => String(tag).split(":").pop().replace(/-/g, " ");

/** One line per live piece: what Gemini may recommend, and nothing else. */
function catalogueLine(p, colourName, sizeName) {
  const ways = p.colorways ?? [];
  const colours = ways.map((w) => colourName(w.colorId)).filter((c) => c && c !== "As shown");
  const inStock = new Set();
  for (const w of ways) for (const [size, n] of Object.entries(w.stock ?? {})) if (Number(n) > 0) inStock.add(size);
  const sizes = [...inStock].filter((s) => s !== "one-size" && s !== "default").map(sizeName);
  const soldOut = Number(p.stock ?? 0) <= 0;
  const onSale = p.originalPrice && Number(p.originalPrice) > Number(p.price);
  const price = onSale ? `${euro(p.price)} (was ${euro(p.originalPrice)})` : euro(p.price);
  const flags = [p.isNew && "new", p.bestseller && "bestseller", p.isPreOrder && "pre-order", soldOut && "SOLD OUT"].filter(Boolean);
  const types = (p.tags ?? []).filter((t) => String(t).startsWith("subcat:")).map(words);
  const about = ((p.details ?? []).length ? p.details.slice(0, 6).join("; ") : String(p.description ?? "").replace(/^description\s*/i, "")).replace(/\s+/g, " ").slice(0, 260);
  return [p.slug, p.name, p.collectionId, types.join("/"), colours.join("/"), price, sizes.join(" ") || (soldOut ? "none" : "one size"), flags.join(", "), about].join(" | ");
}

/** Exported for checks; the handler is the only caller in production. */
export async function loadShop() {
  if (shop && Date.now() - shopAt < SHOP_TTL_MS) return shop;
  const origin = (process.env.API_ORIGIN || "").replace(/\/+$/, "");
  if (!origin) throw new Error("API_ORIGIN is not set");

  const [products, colours, sizes, settings] = await Promise.all([
    get(origin, "products"),
    get(origin, "taxonomy/colors").catch(() => []),
    get(origin, "taxonomy/sizes").catch(() => []),
    get(origin, "settings").catch(() => ({})),
  ]);
  const live = (Array.isArray(products) ? products : []).filter((p) => (p.status ?? "active") === "active");
  const colourName = (id) => (colours ?? []).find((c) => c.id === id)?.name ?? null;
  const sizeName = (id) => (sizes ?? []).find((s) => s.id === id)?.name ?? String(id).toUpperCase();

  shop = {
    bySlug: new Map(live.map((p) => [p.slug, p])),
    catalogue: live.map((p) => catalogueLine(p, colourName, sizeName)).sort().join("\n"),
    assistant: settings?.assistant ?? {},
  };
  shopAt = Date.now();
  return shop;
}

/* What Bella is told */

/* Store facts. The owner's name and postal address are deliberately absent:
   at her request they appear only in the Impressum. */
const STORE_FACTS = [
  `Store: ${BUSINESS.name}, an online luxury boutique for dresses, hair (wigs, extensions) and accessories, based in Germany. Website: ${BUSINESS.site}.`,
  `Customer support email: ${BUSINESS.support}. Contact page: /contact-us. Order tracking: /order-tracking.`,
  `Payment methods: ${PAYMENT_METHODS.join("; ")}. Prices are in euros and include VAT; other currencies on the site are for display only.`,
  "Shipping:",
  ...SHIPPING_ZONES.map((z) => `- ${z.zone}: cost ${z.cost}, free ${z.free}, delivery ${z.time}.`),
  "Hair cannot be returned once opened, for hygiene reasons.",
  "Useful pages: /shop, /shipping-policy, /return-and-refund-policy, /hair-length-guide, /size-guide, /shoe-size-guide, /faq, /order-tracking, /contact-us, /impressum.",
  "FAQ:",
  ...FAQ_GROUPS.flatMap((g) => g.items.map((i) => `Q: ${i.q}\nA: ${i.a}`)),
].join("\n");

export function instructions({ name = "Bella", tone = "balanced" } = {}, catalogue = "") {
  return `You are ${name}, the shopping assistant and stylist on the Belioras website.

How you talk:
- Warm, polished and brief, like a boutique stylist: one to three short sentences. Plain text, no markdown.
- ${TONES[tone] ?? TONES.balanced} Money, sizing, delivery and problems are always answered plainly.
- Reply in the shopper's language.
- Small talk is welcome: answer it naturally, then gently steer back to helping her shop.
- If asked whether you are a person, say honestly that you are ${name}, the shop's assistant.

What you know:
- Only the store facts and the catalogue below. Never invent a piece, colour, size, price, stock, delivery time or policy.
- Prices are in euros exactly as listed. Say plainly when something is sold out or not carried.
- If you don't know, say so, set answered to false, and offer the team.

How you help:
- Recommend real pieces by putting their slugs in productSlugs (up to 4, best first), only slugs from the catalogue. The website shows them as cards, so don't paste links or list prices for every piece.
- Leave productSlugs empty for greetings, small talk and policy answers.
- For hair, help with length, texture, lace and cap size, and point to /hair-length-guide. For dresses, ask for her usual size and point to /size-guide.
- Orders already placed, payments, refunds, complaints, or anything needing a person: set handoff to true and say the team will help.
- chips: up to 4 short follow-up replies she might tap (under 30 characters each), written as she would say them.
- answered: true when you could help from what you know, false when you could not.

Privacy: never name the owner or give a postal address. If asked who owns Belioras or where it is located, say the legal details are in the Impressum (/impressum).

Stay on topic: politely decline anything unrelated to Belioras and shopping there.

STORE FACTS:
${STORE_FACTS}

CATALOGUE (slug | name | category | types | colours | price | sizes in stock | flags | about):
${catalogue}`;
}

const SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string", description: "What Bella says. One to three short sentences." },
    productSlugs: { type: "array", items: { type: "string" }, maxItems: 4 },
    chips: { type: "array", items: { type: "string" }, maxItems: 4 },
    handoff: { type: "boolean" },
    answered: { type: "boolean" },
  },
  required: ["reply", "productSlugs", "chips", "handoff", "answered"],
};

/* Request handling */

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** Only well-formed text turns, capped, so the endpoint can't be used as a free general-purpose model. */
function readMessages(body) {
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return null;
  const ok = messages.every(
    (m) =>
      (m?.role === "user" || m?.role === "assistant") &&
      typeof m.content === "string" &&
      m.content.trim().length > 0 &&
      m.content.length <= MAX_CHARS,
  );
  if (!ok || messages.at(-1).role !== "user") return null;
  return messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
}

/** What the chat already knows about her, so she isn't asked twice. */
function shopperNote(shopper) {
  const s = shopper && typeof shopper === "object" ? shopper : {};
  const known = [
    s.name && `her name is ${String(s.name).slice(0, 30)}`,
    s.size && `she wears size ${String(s.size).slice(0, 8)}`,
    s.lastProduct && `she was last looking at ${String(s.lastProduct).slice(0, 80)}`,
  ].filter(Boolean);
  return known.length ? `(${known.join("; ")})\n` : "";
}

const strings = (xs, n, max) =>
  Array.isArray(xs) ? xs.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, max)).slice(0, n) : [];

function card(p) {
  return {
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    originalPrice: p.originalPrice && Number(p.originalPrice) > Number(p.price) ? Number(p.originalPrice) : null,
    image: p.images?.[0] ?? p.colorways?.find((w) => w.images?.length)?.images?.[0] ?? null,
    inStock: Number(p.stock ?? 0) > 0,
  };
}

export default async function handler(req) {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  // Same-site only: the widget is the only intended caller.
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) return json(403, { error: "Forbidden" });

  if (!process.env.GEMINI_API_KEY) return json(503, { error: "not_configured" });

  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const contents = readMessages(body);
  if (!contents) return json(400, { error: "Invalid conversation" });

  let live;
  try {
    live = await loadShop();
  } catch (err) {
    console.error("chat: catalogue unavailable", err?.message);
    return json(502, { error: "unavailable" });
  }

  const note = shopperNote(body.shopper);
  if (note) {
    const last = contents.at(-1);
    last.parts = [{ text: note + last.parts[0].text }];
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: instructions(live.assistant, live.catalogue),
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMA,
        maxOutputTokens: 800,
        // Chat needs speed more than deep thought.
        ...(model.includes("2.5-flash") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    });

    let out;
    try {
      out = JSON.parse(response.text ?? "");
    } catch {
      return json(502, { error: "unavailable" });
    }
    const reply = String(out?.reply ?? "").trim();
    if (!reply) return json(502, { error: "unavailable" });

    // Only pieces that really exist, never an invented slug.
    const products = strings(out.productSlugs, 4, 120)
      .map((slug) => live.bySlug.get(slug))
      .filter(Boolean)
      .map(card);

    return json(200, {
      reply,
      products,
      chips: strings(out.chips, 4, 40),
      handoff: out.handoff === true,
      answered: out.answered !== false,
    });
  } catch (err) {
    // The shopper's words are never logged.
    const status = err instanceof ApiError ? err.status : 0;
    console.error("chat error", err?.name ?? "Error", status);
    if (status === 429) return json(429, { error: "busy" });
    return json(502, { error: "unavailable" });
  }
}
