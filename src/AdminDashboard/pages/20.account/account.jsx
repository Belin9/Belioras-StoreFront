/* Admin Dashboard Page: Account */
import { useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, Save } from "lucide-react";

import { useStaffAuth } from "@/context/auth/useAuthRealm";
import { useToast } from "@/context/ToastContext";
import Panel, { PanelRows } from "@/AdminDashboard/components/Panel";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import PhoneField from "@/components/ui/PhoneField";

/** The server's rule (auth.schema.js). */
const MIN_LENGTH = 8;

/**
 * Your own account: the name colleagues see, the email you sign in with, your
 * password, and signing out of every device. Open to every staff member,
 * whatever their role — it is the one page about yourself.
 */
export default function DashAccount() {
  const { user, updateProfile, changePassword, logoutAll } = useStaffAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const profile = useForm({
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", currentPassword: "" },
  });
  const email = useWatch({ control: profile.control, name: "email" });
  const emailChanged = (email ?? "").trim().toLowerCase() !== (user?.email ?? "").toLowerCase();

  const security = useForm({ defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });

  /** The server's per-field reasons go on their boxes; anything else is a toast. */
  const fail = (form, err, fallback) => {
    const fields = err?.fieldErrors ?? err?.details?.fieldErrors;
    if (fields) for (const [name, message] of Object.entries(fields)) form.setError(name, { message });
    else toast(err?.message ?? fallback, "error");
  };

  const saveProfile = async ({ currentPassword, ...values }) => {
    const patch = { name: values.name.trim(), phone: values.phone?.trim() ?? "" };
    if (emailChanged) Object.assign(patch, { email: values.email.trim().toLowerCase(), currentPassword });
    try {
      const updated = await updateProfile(patch);
      profile.reset({ name: updated.name ?? "", email: updated.email, phone: updated.phone ?? "", currentPassword: "" });
      toast(emailChanged ? `Saved. You now sign in with ${updated.email}.` : "Saved.", "success");
    } catch (err) {
      fail(profile, err, "Could not save your details.");
    }
  };

  const savePassword = async ({ currentPassword, newPassword }) => {
    try {
      await changePassword({ currentPassword, newPassword });
      security.reset();
      toast("Password changed. Your other devices have been signed out.", "success");
    } catch (err) {
      fail(security, err, "Could not change your password.");
    }
  };

  const signOutEverywhere = useCallback(async () => {
    navigate("/atelier", { replace: true });
    try {
      await logoutAll();
      toast("Signed out on every device.", "success");
    } catch (err) {
      toast(err?.message ?? "Could not sign you out everywhere. Please try again.", "error");
    }
  }, [logoutAll, navigate, toast]);

  return (
    <PanelRows>
      <Panel
        title="Profile"
        hint="Your name is how colleagues see you in the Team list and the activity log. Your email is what you sign in with."
      >
        <form onSubmit={profile.handleSubmit(saveProfile)} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required error={profile.formState.errors.name?.message}>
              <input autoComplete="name" {...profile.register("name", { required: "Enter your name.", maxLength: { value: 120, message: "At most 120 characters." } })} />
            </Field>
            <Field label="Email" required error={profile.formState.errors.email?.message} helper="You sign in with this address.">
              <input
                type="email"
                autoComplete="email"
                {...profile.register("email", {
                  required: "Enter your email address.",
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Check that address." },
                })}
              />
            </Field>
            <PhoneField register={profile.register} setValue={profile.setValue} watch={profile.watch} label="Telephone" />
            {emailChanged && (
              <Field
                label="Current password"
                required
                error={profile.formState.errors.currentPassword?.message}
                helper="Changing the email you sign in with needs your password."
              >
                <input
                  type="password"
                  autoComplete="current-password"
                  {...profile.register("currentPassword", { required: "Enter your password to change your email." })}
                />
              </Field>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" icon={Save} loading={profile.formState.isSubmitting} disabled={!profile.formState.isDirty}>
              Save changes
            </Button>
          </div>
        </form>
      </Panel>

      <Panel
        title="Password"
        hint="Changing it keeps you signed in here and signs you out on every other device. Forgotten it? Ask an administrator to reset it from Team & roles."
      >
        <form onSubmit={security.handleSubmit(savePassword)} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current password" required className="sm:col-span-2" error={security.formState.errors.currentPassword?.message}>
              <input type="password" autoComplete="current-password" {...security.register("currentPassword", { required: "Enter your current password." })} />
            </Field>
            <Field label="New password" required error={security.formState.errors.newPassword?.message} helper={`At least ${MIN_LENGTH} characters.`}>
              <input
                type="password"
                autoComplete="new-password"
                {...security.register("newPassword", {
                  required: "Choose a new password.",
                  minLength: { value: MIN_LENGTH, message: `At least ${MIN_LENGTH} characters.` },
                  maxLength: { value: 72, message: "At most 72 characters." },
                })}
              />
            </Field>
            <Field label="Confirm new password" required error={security.formState.errors.confirmPassword?.message}>
              <input
                type="password"
                autoComplete="new-password"
                {...security.register("confirmPassword", {
                  validate: (value) => value === security.getValues("newPassword") || "These do not match.",
                })}
              />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" icon={KeyRound} loading={security.formState.isSubmitting}>
              Change password
            </Button>
          </div>
        </form>
      </Panel>

      <Panel
        title="Signed-in devices"
        hint="Left the dashboard open on a shared computer, or lost a phone? This ends every session, including this one."
        action={
          <Button variant="secondary" icon={LogOut} onClick={signOutEverywhere}>
            Sign out everywhere
          </Button>
        }
      />
    </PanelRows>
  );
}
