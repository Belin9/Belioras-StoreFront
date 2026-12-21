/* Bella's own rules: how she answers when the AI is off or out of reach
 *
 * Not a language model, and she never says she is one. She knows her name and
 * the shopper's (on this device), small talk, the FAQ and policies, and the
 * live catalogue by keyword and price. Anything she cannot place goes to the
 * team, and is logged as not answered. Returns the same shape as the AI:
 * { reply, products, chips, handoff, answered }.
 */
import { FAQ_GROUPS } from "../../../data/faq";
import { BUSINESS } from "../../../pages/legal/legalDetails";

/** Lower-case without accents, so "elegance" finds "Élégance". */
const fold = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const STOP = new Set(
  "a an and any are as at be can could do does for from get got have how i i'm im in is it its me my need of on or please show some tell that the there this to want was what when where which who why will with would you your hi hello hey find looking look something".split(" "),
);

const stem = (w) => w.replace(/(ies)$/, "y").replace(/(es|s)$/, "");
const terms = (text) =>
  fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);

/** Telling her a name or a size: her rules handle it, so it is remembered on this device. */
export function isPersonal(text) {
  return NAMING.test(text) || (SIZE.test(text) && !PRICE_CAP.test(text));
}

// Few choices at a time, as a stylist would.
const MAX_CARDS = 2;

const reply = (text, extra = {}) => ({ reply: text, products: [], chips: [], handoff: false, answered: true, ...extra });

/* Things she recognises before searching anything */

const NAMING = /\b(?:my name is|my name's|call me|i'?m called)\s+([\p{L}'-]{2,30})/iu;
const SIZE = /\b(?:i(?:'?m| am)? (?:a |an )?(?:size )?|i wear (?:a |an )?(?:size )?|my size is |size )(xxs|xs|s|m|l|xl|xxl|\d{2})\b/i;
const GREETING = /^(hi|hello|hey|hallo|guten tag|bonjour|hola|ciao|good (morning|afternoon|evening))\b[\s!.]*$/i;
const THANKS = /\b(thanks|thank you|danke|merci|grazie|gracias|perfect|great)\b/i;
const BYE = /\b(bye|goodbye|tschüss|ciao|see you)\b/i;
const HUMAN = /\b(person|human|someone|agent|staff|team|whatsapp|call|phone)\b/i;
const TRACKING = /\b(where is my (order|parcel|package)|track(ing)?( my)? (order|parcel|package)|order status)\b/i;
const ORDER_ISSUE = /\b(refund|damaged|broken|faulty|wrong (item|size|colou?r)|complain|complaint|cancel|charged twice|didn'?t (arrive|receive|come)|(?:has|have)n'?t (arrived|come|received)|(?:has|have|is|was)? ?not (arrived|received|come)|never (arrived|came)|missing|where is my order|speak to (someone|a person))\b/i;
const IDENTITY = /\b(are you (a )?(bot|robot|human|real|person|ai)|who are you)\b/i;
// Asked how to pay, not about duty: "what can I pay with?", "do you take PayPal?"
const PAYMENT = /\b(pay(ing|ment)?|paypal|klarna|card|credit|debit|apple pay|google pay|instal?ments?|bank transfer)\b/i;
const DUTIES = /\b(customs?|duty|duties|import|tax|taxes|vat)\b/i;
// Asked for styling help without saying what for.
const STYLE_ASK = /\b(recommend|suggest|advi[cs]e|outfit|style me|what (should|can|could) i wear|something (nice|elegant|special|to wear))\b/i;
const STYLE_FILLER = new Set(["recommend", "suggest", "advice", "advise", "outfit", "dress", "dresses", "style", "wear", "nice", "elegant", "special", "should", "could", "beautiful", "pretty", "lovely", "good", "best"].map((w) => w.replace(/(ies)$/, "y").replace(/(es|s)$/, "")));
const COMPLETE_LOOK = /\b(complete (the|my) look|accessori[sz]e|what (goes|would go) with)\b/i;
const OTHER_COLOUR = /^(a |another |in a )?(different|other) colou?r\??$/i;
const OCCASIONS = [
  { re: /\bwedding\b/i, avoidWhite: true, words: ["wedding", "guest", "formal", "evening"], tip: "For a wedding, choose an elegant, flowing silhouette in a soft or jewel colour, and leave white to the bride. Gold or pearl jewellery, a satin clutch and a sleek updo complete the look beautifully." },
  { re: /\b(gala|ball|black tie|prom)\b/i, words: ["gala", "prom", "formal", "maxi"], tip: "A gala calls for a full-length gown with presence. Keep jewellery statement but singular, add a metallic clutch, and choose a polished, glamorous hairstyle." },
  { re: /\b(party|birthday|cocktail|club)\b/i, words: ["cocktail", "party", "birthday", "mini"], tip: "For a party, a cocktail or mini length lets you move with ease. Pair it with strappy heels, sparkling earrings and soft, voluminous hair." },
  { re: /\b(dinner|date|evening|night out)\b/i, words: ["evening", "cocktail", "midi"], tip: "For an evening out, a refined midi or maxi in a rich colour is effortlessly elegant. Delicate jewellery and a small clutch keep it graceful." },
];
const OCCASION_CHIPS = ["A wedding", "A party or birthday", "Dinner or date night", "A gala or formal event"];

const PRICE_CAP = /\b(?:under|below|less than|max(?:imum)?|up to|no more than)\s*€?\s*(\d{2,5})\s*(?:€|eur|euros?)?/i;

const CATEGORY_WORDS = {
  hair: ["wig", "wigs", "hair", "unit", "units", "bob", "lace", "frontal", "extension", "extensions", "bundle", "bundles", "curly", "straight", "wavy"],
  dresses: ["dress", "dresses", "gown", "gowns", "maxi", "midi", "mini", "coat", "evening"],
  accessories: ["accessory", "accessories", "necklace", "earring", "earrings", "bracelet", "ring", "jewellery", "jewelry", "bag", "bags", "studs"],
};

/* The FAQ, as answers she can match */

const PAYMENT_ANSWER = FAQ_GROUPS.flatMap((g) => g.items).find((i) => /what can i pay with/i.test(i.q))?.a ?? "All available payment methods will be displayed at checkout.";

// The FAQ, plus the policy facts it doesn't spell out (contact).
const POLICIES = [
  { q: "contact email reach support write", a: `You can write to us at ${BUSINESS.support} or through the contact page (/contact-us). We reply within one working day.` },
];
const FAQ = [...FAQ_GROUPS.flatMap((g) => g.items), ...POLICIES].map((i) => ({ q: i.q, a: i.a, qTerms: new Set(terms(i.q)), aTerms: new Set(terms(i.a)) }));

function bestFaq(words) {
  let best = null;
  for (const item of FAQ) {
    const score = words.reduce((n, w) => n + (item.qTerms.has(w) ? 2 : item.aTerms.has(w) ? 0.5 : 0), 0);
    if (score > (best?.score ?? 0)) best = { item, score };
  }
  return best && best.score >= 2 ? best.item : null;
}

/* The catalogue, by keyword */

function haystack(p) {
  const tags = (p.tags ?? []).map((t) => String(t).split(":").pop().replace(/-/g, " "));
  const colours = (p.colors ?? []).map((c) => String(c).replace(/-/g, " "));
  return new Set(terms([p.name, p.collectionId, ...(p.details ?? []).slice(0, 8), ...tags, ...colours].join(" ")));
}

function searchProducts(products, words, maxPrice) {
  const wanted = words.filter((w) => !/^\d+$/.test(w));
  const scored = products
    .filter((p) => maxPrice == null || Number(p.price) <= maxPrice)
    .map((p) => {
      const hay = haystack(p);
      return { p, score: wanted.filter((w) => hay.has(w)).length };
    })
    .filter(({ score }) => score > 0 || (wanted.length === 0 && maxPrice != null))
    // In stock first, then the best match.
    .sort((a, b) => b.score - a.score || Number(b.p.stock > 0) - Number(a.p.stock > 0));
  const top = scored[0]?.score ?? 0;
  return scored.filter(({ score }) => score === top).slice(0, MAX_CARDS).map(({ p }) => p);
}

/** Dresses for an occasion: the best match by occasion tags, in stock, never white for a wedding. */
function dressesFor(products, occasion) {
  const dresses = products.filter((p) => p.collectionId === "dresses" && Number(p.stock ?? 0) > 0 && !(occasion.avoidWhite && haystack(p).has("white")));
  const scored = dresses
    .map((p) => {
      const hay = haystack(p);
      return { p, score: occasion.words.filter((w) => hay.has(stem(w))).length + (hay.has("dress") ? 0.5 : 0) };
    })
    .filter(({ score }) => score >= 1)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, MAX_CARDS).map(({ p }) => p);
}

export function toCard(p) {
  return {
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    originalPrice: p.originalPrice && Number(p.originalPrice) > Number(p.price) ? Number(p.originalPrice) : null,
    image: p.images?.[0] ?? null,
    inStock: Number(p.stock ?? 0) > 0,
  };
}

/**
 * Bella's answer from her rules.
 * @param {string} question
 * @param {{ products: object[], bella: { name: string }, memory: object }} ctx
 * @returns {{ reply: string, products: object[], chips: string[], handoff: boolean, answered: boolean, remember?: object }}
 */
export function ruleReply(question, { products = [], bella, memory = {} }) {
  const text = question.trim();
  const name = bella?.name ?? "Bella";
  const you = memory.name ? `, ${memory.name}` : "";

  const naming = text.match(NAMING);
  if (naming) {
    const given = naming[1][0].toUpperCase() + naming[1].slice(1);
    return reply(`Lovely to meet you, ${given}. What are you shopping for today?`, {
      remember: { name: given },
      chips: ["Show me wigs", "Show me dresses", "Accessories"],
    });
  }

  const size = text.match(SIZE);
  if (size && !PRICE_CAP.test(text)) {
    const s = size[1].toUpperCase();
    return reply(`Noted, size ${s}. I'll keep that in mind. Shall I show you some dresses?`, {
      remember: { size: s },
      chips: ["Show me dresses", "Size guide"],
    });
  }

  if (GREETING.test(text)) {
    return reply(`Hello${you}! I'm ${name}. Tell me what you're looking for, or ask me about shipping, returns or sizing.`, {
      chips: ["Help me find a wig", "Show me dresses", "How long does shipping take?"],
    });
  }

  if (IDENTITY.test(text)) {
    return reply(`I'm ${name}, the BELIORAS personal styling and shopping assistant. For anything I can't help with, our Customer Care team is always happy to help.`);
  }

  if (TRACKING.test(text)) {
    return reply("You can follow your parcel on the order tracking page (/order-tracking) with your order number and email. If anything looks wrong, our team will help.", {
      handoff: true,
    });
  }

  if (ORDER_ISSUE.test(text)) {
    return reply("I'm so sorry about that. Our Customer Care team will look into it with you personally.", {
      handoff: true,
    });
  }

  if (HUMAN.test(text) && terms(text).length <= 4) {
    return reply("Of course. Our Customer Care team will be happy to help you personally.", { handoff: true });
  }

  if (THANKS.test(text) && terms(text).length <= 3) return reply(`You're very welcome${you}. Anything else I can help with?`);
  if (BYE.test(text) && terms(text).length <= 3) return reply(`Goodbye${you}, and enjoy Belioras.`);

  if (PAYMENT.test(text) && !DUTIES.test(text)) return reply(PAYMENT_ANSWER);

  const words = terms(text);

  // An occasion: styling advice and at most two dresses.
  const occasion = OCCASIONS.find((o) => o.re.test(text));
  const aboutHairOrAccessories = [...CATEGORY_WORDS.hair, ...CATEGORY_WORDS.accessories].some((w) => words.includes(stem(fold(w))));
  if (occasion && !aboutHairOrAccessories) {
    const found = dressesFor(products, occasion);
    if (found.length) {
      return {
        ...reply(`${occasion.tip} ${found.length === 1 ? "This piece would be" : "These two would be"} a lovely place to start.`, {
          chips: ["Complete the look", "A different colour", "Which size should I choose?"],
        }),
        products: found.map(toCard),
      };
    }
    return reply(occasion.tip, { chips: ["Show me dresses", "Which size should I choose?"] });
  }

  if (COMPLETE_LOOK.test(text)) {
    const extras = products.filter((p) => p.collectionId === "accessories" && Number(p.stock ?? 0) > 0).slice(0, MAX_CARDS);
    return {
      ...reply("To complete the look, add one statement piece of jewellery in a metal that flatters the dress, a small clutch, and heels in a neutral or matching tone. A polished hairstyle, sleek or softly curled, brings it all together.", {
        chips: ["Show me wigs", "Which size should I choose?"],
      }),
      products: extras.map(toCard),
    };
  }

  if (OTHER_COLOUR.test(text.trim())) {
    return reply("Of course. Which colour would you love to wear?", { chips: ["A black dress", "A red dress", "A gold dress", "A blue dress"] });
  }

  // Styling help with nothing to go on yet: ask first, like a stylist.
  if (STYLE_ASK.test(text) && words.every((w) => STYLE_FILLER.has(w))) {
    return reply(`I'd love to help you find the perfect look${you}. What is the occasion, and do you have a colour or style in mind?`, {
      chips: OCCASION_CHIPS,
    });
  }

  const cap = text.match(PRICE_CAP);
  const maxPrice = cap ? Number(cap[1]) : null;

  // A question about the shop's policies first: "how long does shipping take?"
  const faq = bestFaq(words);
  const wantsProducts = Object.values(CATEGORY_WORDS).flat().some((w) => words.includes(stem(fold(w)))) || maxPrice != null;
  if (faq && !wantsProducts) return reply(faq.a);

  // Then the catalogue: "black curly wig under 300".
  const found = searchProducts(products, words, maxPrice);
  if (found.length) {
    const inStock = found.filter((p) => Number(p.stock ?? 0) > 0);
    const lead = inStock.length
      ? `Here ${found.length === 1 ? "is a piece" : "are two pieces"} you might love${maxPrice ? ` under €${maxPrice}` : ""}.`
      : "These match, but they're sold out at the moment. Our Customer Care team can tell you when they're back.";
    return { ...reply(lead, { chips: ["Which size should I choose?", "How long does shipping take?"] }), products: found.map(toCard), handoff: !inStock.length };
  }

  if (faq) return reply(faq.a);

  // She couldn't place it: honest, and the team takes over.
  return reply("I'm not sure about that one. Our Customer Care team can help you personally, or ask me about an occasion, a style or our delivery and returns.", {
    handoff: true,
    answered: false,
    chips: ["Help me find a wig", "Show me dresses", "How do returns work?"],
  });
}
