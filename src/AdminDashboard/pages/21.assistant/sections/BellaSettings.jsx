/* Admin Dashboard Page: Bella - BellaSettings */
import { useState } from "react";

import Panel, { PanelRows } from "@/AdminDashboard/components/Panel";
import SaveBar from "@/AdminDashboard/components/SaveBar";
import Toggle from "@/AdminDashboard/components/Toggle";
import { serverKnows } from "@/api/serverFields";
import Field from "@/components/ui/Field";
import { BELLA_DEFAULTS, TONES, bellaSettings } from "@/components/layout/chat/bella";
import { useStaffAuth } from "@/context/auth/useAuthRealm";
import { useToast } from "@/context/ToastContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getSettings, updateSettings } from "@/services/content/settingsApi";
import { cn } from "@/utils/cn";

/** Her settings are `settings.assistant`; only that section is saved here. */
export default function BellaSettings() {
  const { data: settings, loading, refresh } = useAsyncData(getSettings, []);
  if (loading || !settings) return <div className="skeleton h-64 w-full" aria-hidden="true" />;
  return <Editor stored={bellaSettings(settings)} onSaved={refresh} />;
}

const toDraft = (b) => ({ ...b, chipsText: b.chips.join("\n") });
const fromDraft = (d) => ({
  enabled: d.enabled,
  name: d.name.trim() || BELLA_DEFAULTS.name,
  greeting: d.greeting.trim() || BELLA_DEFAULTS.greeting,
  tone: d.tone,
  chips: d.chipsText.split("\n").map((c) => c.trim().slice(0, 40)).filter(Boolean).slice(0, 6),
});

function Editor({ stored, onSaved }) {
  const { toast } = useToast();
  const { canEdit } = useStaffAuth();
  const editable = canEdit("assistant");
  const [draft, setDraft] = useState(() => toDraft(stored));
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const preview = fromDraft(draft);
  const dirty = JSON.stringify(preview) !== JSON.stringify(fromDraft(toDraft(stored)));
  const waiting = !serverKnows("settings", "assistant");

  const save = async () => {
    setSaving(true);
    try {
      await updateSettings({ assistant: preview });
      toast(`${preview.name} is updated in the shop.`, "success");
      onSaved();
    } catch (err) {
      toast(err.message ?? "Could not save those settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {waiting && (
        <p className="mb-6 border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] text-espresso">
          <strong className="font-semibold">Waiting on a server update.</strong> Bella is already in the shop with the settings shown
          here, but changes can&rsquo;t be saved until the server stores them.
        </p>
      )}

      <fieldset disabled={!editable} className="m-0 min-w-0 border-0 p-0">
        <PanelRows>
          <Panel title="The assistant" hint="The chat button in the corner of every page except checkout.">
            <div className="space-y-5">
              <Toggle checked={draft.enabled} onChange={(v) => set("enabled", v)} label="Showing in the shop" description="Off removes her button and every “Ask Bella” link." />
              <Field label="Name" helper="What she is called in the chat.">
                <input value={draft.name} maxLength={24} onChange={(e) => set("name", e.target.value)} className="max-w-xs" />
              </Field>
              <Field label="Greeting" helper="Her first message. Once a shopper has told her their name, she greets them by it instead.">
                <textarea rows={3} value={draft.greeting} maxLength={240} onChange={(e) => set("greeting", e.target.value)} className="h-auto resize-y" />
              </Field>
            </div>
          </Panel>

          <Panel title="Personality" hint="How much charm she shows. Prices, sizing, delivery and problems are always answered plainly.">
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Tone">
              {TONES.map((t) => {
                const on = draft.tone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("tone", t.id)}
                    className={cn("border p-4 text-left transition-colors", on ? "border-espresso bg-ivory-100" : "border-umber-100 hover:border-espresso/50")}
                  >
                    <strong className="block font-display text-[15px] text-espresso">{t.label}</strong>
                    <span className="mt-1 block text-[12px] text-espresso-soft">{t.text}</span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="Suggestion buttons" hint="One-tap questions under her greeting, so a shopper can start without typing. Four to six work best.">
            <Field label="Buttons" helper="One per line, up to six, each under 40 characters.">
              <textarea rows={5} value={draft.chipsText} onChange={(e) => set("chipsText", e.target.value)} className="h-auto resize-y" />
            </Field>
            <div className="mt-5 bg-ivory-100 p-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-espresso-soft">What shoppers see</p>
              <p className="mb-3 max-w-[46ch] bg-white px-4 py-2.5 text-[14px] leading-relaxed text-espresso shadow-sm">{preview.greeting}</p>
              <div className="flex flex-wrap gap-2">
                {preview.chips.map((c) => (
                  <span key={c} className="rounded-full border border-gold-500/40 bg-white px-3 py-1.5 text-[12px] text-espresso">
                    {c}
                  </span>
                ))}
                {!preview.chips.length && <span className="text-[12px] text-espresso-soft">No buttons. Shoppers will just see the greeting.</span>}
              </div>
            </div>
          </Panel>

          <Panel title="AI answers" hint="How Bella writes her replies.">
            <p className="text-[13px] leading-relaxed text-espresso-soft">
              With the Gemini key set on the website (Netlify › Environment variables › <code>GEMINI_API_KEY</code>), Bella answers in her
              own words from the live collection, the FAQ and your policies. Without it, or if it is ever unavailable, she still answers
              from her built-in rules: the FAQ, product search, and a hand-off to your team.
            </p>
          </Panel>
        </PanelRows>
      </fieldset>

      {editable && !waiting && <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(toDraft(stored))} />}
    </>
  );
}
