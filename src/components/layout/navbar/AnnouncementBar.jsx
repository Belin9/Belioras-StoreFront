/* Layout Component: AnnouncementBar */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAsyncData } from "../../../hooks/useAsyncData";
import { useLanguage } from "../../../context/LanguageContext";
import { getTopBanner } from "../../../services/marketing/promotionsApi";

export default function AnnouncementBar() {
  const { data: banner } = useAsyncData(getTopBanner, []);
  const { t } = useLanguage();

  const announcements = banner?.announcements ?? [];

  // Language and currency now live in the header row on every width, so an
  // empty promo list leaves nothing to show here.
  if (announcements.length === 0) return null;

  return <AnnouncementRotator announcements={announcements} t={t} />;
}

const HOLD_MS = 5000;

/**
 * One message at a time, centred and still, changing every few seconds
 * with a short fade. A scrolling ticker kept the top of every page moving,
 * which works against a calm, expensive feel. Pauses on hover and focus,
 * and stays on the first message for anyone who prefers reduced motion.
 */
function AnnouncementRotator({ announcements, t }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = announcements.length;

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), HOLD_MS);
    return () => window.clearInterval(id);
  }, [count, paused]);

  const message = announcements[index % count];
  // Messages are dashboard-editable content, so they carry a translation key
  // plus the authored English as the fallback. The string form is still
  // accepted while data migrates.
  const text =
    typeof message === "string" ? message : message.key ? t(message.key, message.text ?? message.default) : message.text;

  return (
    <div
      className="bg-espresso text-ivory-50"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p aria-live="polite" className="mx-auto flex min-h-9 max-w-[87.5rem] items-center justify-center px-6 text-center">
        <span key={index} className="animate-[fade-in_600ms_ease-out] text-[11px] font-medium uppercase tracking-[0.18em]">
          {message?.link ? (
            <Link to={message.link} className="transition-opacity hover:opacity-80">
              {text}
            </Link>
          ) : (
            text
          )}
        </span>
      </p>
    </div>
  );
}
