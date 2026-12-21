/* Admin Dashboard: TeamTable — ResetPasswordDialog */
import { useState } from "react";
import { Check, Copy, KeyRound, TriangleAlert } from "lucide-react";

import Modal from "../../../../../components/common/Modal";
import Button from "../../../../../components/ui/Button";

/**
 * Resets a colleague's forgotten password, in two steps: say what will happen,
 * then show the temporary password the server chose — once, as when an
 * account is created. Remount with a `key` per opening so a second reset never
 * shows the first one's password.
 */
export function ResetPasswordDialog({ member, onClose, onReset }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);

  const reset = async () => {
    setSaving(true);
    setError("");
    try {
      setDone(await onReset(member));
    } catch (err) {
      setError(err?.message ?? "Could not reset the password.");
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(done.temporaryPassword);
      setCopied(true);
    } catch {
      setError("Could not copy. Select the password and copy it by hand.");
    }
  };

  return (
    <Modal
      open={Boolean(member)}
      onClose={onClose}
      title={done ? `New temporary password for ${member?.name}` : `Reset ${member?.name ?? "their"}'s password?`}
      width="max-w-xl"
    >
      {done ? (
        <div className="space-y-5">
          <p className="text-[14px] leading-relaxed text-espresso-soft">
            Give <strong className="font-medium text-espresso">{member?.name}</strong> this temporary password. It is shown
            only now. When they sign in with it, they choose their own before reaching the dashboard.
          </p>

          <div className="flex items-center gap-2 border border-umber-100 bg-white p-2 pl-3">
            <KeyRound className="size-4 shrink-0 text-espresso/40" aria-hidden="true" />
            <input
              readOnly
              value={done.temporaryPassword}
              onFocus={(e) => e.target.select()}
              aria-label="Temporary password"
              className="min-w-0 flex-1 bg-transparent font-mono text-[14px] tracking-wide text-espresso outline-none"
            />
            <Button size="sm" variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <p className="flex items-start gap-2.5 border-l-2 border-gold-500 bg-gold-500/5 py-2 pl-3 text-[12px] leading-relaxed text-espresso-soft">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-gold-700" aria-hidden="true" />
            <span>Send it to them directly, not in a group message. Only its hash is stored, so it can&rsquo;t be shown again. Reset it again if it is lost.</span>
          </p>

          {error && <p role="alert" className="text-[13px] text-error">{error}</p>}

          <div className="surface-header sticky -bottom-5 z-10 -mx-6 -mb-5 mt-2 border-t border-umber-50 px-6 py-3 flex justify-end">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-espresso-soft">
            <li>Their current password stops working.</li>
            <li>They are signed out on every device.</li>
            <li>You get a temporary password to give them; they replace it when they next sign in.</li>
          </ul>

          {error && <p role="alert" className="border-l-2 border-error py-1 pl-3 text-[13px] text-error">{error}</p>}

          <div className="surface-header sticky -bottom-5 z-10 -mx-6 -mb-5 mt-2 border-t border-umber-50 px-6 py-3 flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button icon={KeyRound} loading={saving} onClick={reset}>Reset password</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
