/* Layout Component: ChatWidget — Bella's launcher and panel */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Headset, Send, X } from "lucide-react";

import { useCurrency } from "../../../context/CurrencyContext";
import { useCustomerAuth } from "../../../context/auth/useAuthRealm";
import { getProducts } from "../../../services/catalog/productsApi";
import { logQuestion } from "../../../services/content/assistantQuestionsApi";
import { cn } from "../../../utils/cn";
import { forgetMemory, greetingFor, onAskBella, readMemory, remember } from "./bella";
import { isPersonal, ruleReply } from "./bellaRules";
import { sendChat, whatsappHref } from "./chatApi";
import HandoverForm from "./HandoverForm";
import WhatsAppIcon from "./WhatsAppIcon";

const STORAGE_KEY = "belioras:chat";
const MAX_CHARS = 1000;

// sessionStorage can throw (private mode, blocked storage): the chat simply
// starts fresh in that case.
function loadMessages() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveMessages(messages) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    /* storage unavailable */
  }
}

/** Bella's mark: a small crown over her initial, in the brand's gold. */
export function BellaMark({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M6 8.5 8.5 11 12 6.5 15.5 11 18 8.5 17 13H7Z" />
      <path d="M7.5 16.5h9" />
      <path d="M9 19.5h6" />
    </svg>
  );
}

/** Round launcher button, rendered inside the bottom-right stack. */
export function ChatLauncher({ open, onToggle, buttonRef, name = "Bella" }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls="belioras-chat"
      aria-label={open ? `Close the chat with ${name}` : `Ask ${name}, our shopping assistant`}
      title={open ? "Close chat" : `Ask ${name}`}
      className="liquid-hover flex size-12 items-center justify-center rounded-full border border-gold-500/30 bg-espresso text-gold-400 shadow-large transition-colors hover:text-gold-300"
    >
      {open ? <X className="liquid-icon size-5" aria-hidden="true" /> : <BellaMark className="liquid-icon size-6" />}
    </button>
  );
}

/**
 * The conversation with Bella. Bottom sheet on phones, a card beside the
 * launcher on larger screens. The AI answers when the site has it; otherwise,
 * or whenever it can't, Bella answers from her own rules, so the shopper sees
 * the same kind of reply either way.
 */
export function ChatPanel({ open, onOpen, onClose, whatsapp, bella }) {
  const [messages, setMessages] = useState(loadMessages);
  const [memory, setMemory] = useState(readMemory);
  // The greeting as the visit began, so learning her name later doesn't rewrite it.
  const [openingMemory] = useState(readMemory);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  // The Customer Care form, open at the end of the conversation.
  const [handover, setHandover] = useState(false);
  const { user } = useCustomerAuth();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const sendRef = useRef(null);
  const waHref = whatsappHref(whatsapp);

  useEffect(() => saveMessages(messages), [messages]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, sending, open, handover]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function answer(next, content) {
    const known = readMemory();
    const shopper = { name: known.name, size: known.size, lastProduct: known.lastProduct };
    // Telling her a name or a size stays with the rules, which remember it on this device.
    if (!isPersonal(content)) {
      try {
        return await sendChat(next, shopper);
      } catch {
        // The AI is off, slow or busy: her rules answer this one.
      }
    }
    const products = await getProducts().catch(() => []);
    return ruleReply(content, { products, bella, memory: known });
  }

  async function send(text) {
    const content = text.trim().slice(0, MAX_CHARS);
    if (!content || sending) return;

    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setSending(true);
    try {
      const out = await answer(next, content);
      let mem = out.remember ? remember(out.remember) : readMemory();
      if (out.products?.[0]) mem = remember({ lastProduct: out.products[0].name });
      setMemory(mem);
      logQuestion(content, out.answered);
      setMessages((m) => [...m, { role: "assistant", content: out.reply, products: out.products, chips: out.chips, handoff: out.handoff }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong on my side. Our Customer Care team will gladly help you personally.", handoff: true }]);
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    sendRef.current = send;
  });

  // askBella("…") from any page opens the panel and sends the question.
  useEffect(
    () =>
      onAskBella((question) => {
        onOpen();
        if (question) setTimeout(() => sendRef.current?.(question), 150);
      }),
    [onOpen],
  );

  const forget = () => {
    forgetMemory();
    setMemory({});
    setMessages((m) => [...m, { role: "assistant", content: "Done. I've forgotten your name and size on this device." }]);
  };

  const openHandover = () => {
    setHandover(true);
  };

  const handedOver = ({ name, email }) => {
    setHandover(false);
    setMemory(remember({ name: memory.name ?? name.split(" ")[0] }));
    setMessages((m) => [
      ...m,
      { role: "assistant", content: `Thank you, ${name.split(" ")[0]}. Our Customer Care team has your request and will reply to ${email} within one working day.` },
    ]);
  };

  const lastIndex = messages.length - 1;
  const closeOnPhone = () => window.matchMedia("(max-width: 639px)").matches && onClose();

  return (
    <section
      id="belioras-chat"
      role="dialog"
      aria-label={`Chat with ${bella.name}`}
      className={cn(
        open ? "flex" : "hidden",
        "fixed z-[70] flex-col overflow-hidden bg-ivory-50 text-espresso shadow-large",
        "inset-x-0 bottom-0 h-[85dvh] rounded-t-2xl border-t border-gold-500/20",
        "sm:inset-x-auto sm:right-6 sm:h-[600px] sm:max-h-[calc(100dvh-8rem)] sm:w-[400px] sm:rounded-2xl sm:border",
        "sm:bottom-[calc(5.5rem+var(--consent-bar-height,0px))]",
      )}
    >
      <header className="flex items-center gap-3 bg-espresso px-5 py-4 text-ivory-50">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-500/40 text-gold-400">
          <BellaMark className="size-5" />
        </span>
        <p className="min-w-0 flex-1 truncate font-display text-lg leading-tight tracking-wide">{bella.name}</p>
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[11px] uppercase tracking-[0.14em] text-[#25D366] hover:bg-ivory-50/10"
          >
            <WhatsAppIcon className="size-4" />
            <span className="hidden sm:inline">Talk to a person</span>
            <span className="sm:hidden">Person</span>
          </a>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="flex size-11 items-center justify-center rounded-full text-ivory-50/70 hover:bg-ivory-50/10 hover:text-ivory-50"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
        <Bubble role="assistant">{greetingFor(bella, openingMemory)}</Bubble>

        {messages.length === 0 && bella.chips.length > 0 && <Chips options={bella.chips} onPick={send} />}

        {messages.map((m, i) => (
          <div key={i} className="space-y-3">
            <Bubble role={m.role}>{m.content}</Bubble>
            {m.products?.length > 0 && <ProductCards products={m.products} onFollow={closeOnPhone} />}
            {m.handoff && i === lastIndex && !handover && <Handoff onOpen={openHandover} />}
            {i === lastIndex && !sending && m.chips?.length > 0 && <Chips options={m.chips} onPick={send} />}
          </div>
        ))}

        {handover && (
          <HandoverForm
            messages={messages}
            botName={bella.name}
            defaults={{ name: user?.name ?? memory.name ?? "", email: user?.email ?? "" }}
            waHref={waHref}
            onSent={handedOver}
            onCancel={() => setHandover(false)}
          />
        )}

        {sending && (
          <div className="flex items-center gap-1 py-2" aria-label={`${bella.name} is typing`}>
            {[0, 1, 2].map((d) => (
              <i key={d} className="size-1.5 animate-pulse rounded-full bg-espresso/40 motion-reduce:animate-none" style={{ animationDelay: `${d * 160}ms` }} />
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-umber-50 bg-ivory-50 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor="belioras-chat-input" className="sr-only">
            Your message
          </label>
          <textarea
            id="belioras-chat-input"
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={MAX_CHARS}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(draft);
              }
            }}
            placeholder={`Ask ${bella.name}…`}
            className="max-h-28 min-h-11 flex-1 resize-none border border-umber-100 bg-white px-3 py-2.5 text-[14px] text-espresso placeholder:text-espresso/40 focus:border-gold-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="flex size-11 shrink-0 items-center justify-center bg-espresso text-gold-400 transition-opacity disabled:opacity-40"
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-2 px-1 text-[11px] leading-relaxed text-espresso-soft">
          For personalised assistance, our{" "}
          <button type="button" onClick={openHandover} className="underline underline-offset-2 hover:text-espresso">
            Customer Care team
          </button>{" "}
          is always happy to help.
          {(memory.name || memory.size) && (
            <>
              {" "}
              <button type="button" onClick={forget} className="underline underline-offset-2 hover:text-espresso">
                Forget me
              </button>
            </>
          )}
        </p>
      </div>
    </section>
  );
}

function Bubble({ role, children }) {
  const mine = role === "user";
  return (
    <p
      className={cn(
        "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed",
        mine ? "ml-auto rounded-br-md bg-espresso text-ivory-50" : "rounded-bl-md bg-[#efeeec] text-espresso",
      )}
    >
      {children}
    </p>
  );
}

/** Quick replies: tapping one sends it as the shopper's next message. */
function Chips({ options, onPick }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested replies">
      {options.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          className="min-h-9 rounded-full border border-gold-500/40 px-3 text-[12px] text-espresso transition-colors hover:border-gold-700 hover:text-gold-700"
        >
          {c}
        </button>
      ))}
    </div>
  );
}

/** The pieces she picked, side by side; swipe for more. */
function ProductCards({ products, onFollow }) {
  const { format } = useCurrency();
  return (
    <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1">
      {products.slice(0, 4).map((p) => (
        <li key={p.slug} className="w-[140px] shrink-0 snap-start">
          <Link to={`/product/${p.slug}`} onClick={onFollow} className="group block">
            <div className="aspect-[3/4] overflow-hidden bg-ivory-300">
              {p.image && <img src={p.image} alt="" loading="lazy" className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />}
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-espresso group-hover:text-gold-700">{p.name}</p>
            <p className="mt-0.5 text-[12px] text-espresso-soft">
              {format(p.price)}
              {p.originalPrice && <s className="ml-1.5 text-espresso/40">{format(p.originalPrice)}</s>}
              {!p.inStock && " · Sold out"}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** When a person should take over: opens the Customer Care form in the chat. */
function Handoff({ onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-gold-500/50 px-4 text-[13px] font-medium text-espresso transition-colors hover:border-gold-700 hover:text-gold-700"
    >
      <Headset className="size-4" aria-hidden="true" />
      Speak to our Customer Care team
    </button>
  );
}
