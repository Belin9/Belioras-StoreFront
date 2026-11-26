/* Layout Component: FloatingLanguage
 *
 * The language picker, as a round button pinned to the bottom-left corner,
 * opposite WhatsApp and chat on the right. It rides above the cookie bar and
 * the phone's add-to-bag bar the same way they do. Hidden at checkout.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Check, Globe } from "lucide-react";

import { useLanguage } from "../../context/LanguageContext";
import { cn } from "../../utils/cn";

const QUIET_PATHS = ["/checkout"];

export default function FloatingLanguage() {
  const { pathname } = useLocation();
  const { language, setLanguage, locales, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const triggerRef = useRef(null);
  const label = t("common.language", "Language");

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (QUIET_PATHS.some((p) => pathname.startsWith(p)) || locales.length < 2) return null;

  return (
    <div
      className="fixed left-4 z-[60] sm:left-6"
      style={{ bottom: "calc(1.5rem + var(--consent-bar-height, 0px) + var(--addbar-height, 0px))" }}
    >
      {open && (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} className="fixed inset-0 cursor-default" onClick={() => setOpen(false)} />
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute bottom-full left-0 mb-3 w-52 overflow-hidden border border-umber-50 bg-ivory-50 py-1 shadow-large"
          >
            {locales.map((l) => {
              const active = l.code === language;
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setLanguage(l.code);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3 px-4 text-left text-[13px] transition-colors hover:bg-brown-50",
                      active ? "text-gold-700" : "text-espresso",
                    )}
                  >
                    <span className="w-6 text-[10px] font-semibold uppercase tracking-[0.12em] opacity-60">{l.code}</span>
                    <span className="flex-1">{l.label}</span>
                    {active && <Check className="size-4" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${locales.find((l) => l.code === language)?.label ?? language}`}
        title={label}
        className="liquid-hover relative flex size-12 items-center justify-center rounded-full border border-gold-400/40 bg-espresso text-gold-400 shadow-large transition-colors hover:border-gold-400"
      >
        <Globe className="liquid-icon size-5" strokeWidth={1.5} aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-[9px] font-semibold uppercase tracking-wide text-espresso"
        >
          {language}
        </span>
      </button>
    </div>
  );
}
