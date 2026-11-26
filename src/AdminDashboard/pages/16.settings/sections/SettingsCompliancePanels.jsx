/* Admin Dashboard Page: Settings - SettingsCompliancePanels */
import Field from "../../../../components/ui/Field";
import Panel from "@/AdminDashboard/components/Panel";
import AddressFields from "./SettingsAddressFields";
import { FacebookIcon, InstagramIcon, PinterestIcon, TikTokIcon } from "@/components/layout/footer/FooterIcons";
import { cn } from "@/utils/cn";

export function GpsrPanel({ register, errors }) {
  return (
    <Panel
      title="Product safety (GPSR)"
      hint="The shop's details as seller and EU contact, shown on every product page. Each piece's own manufacturer is set on the product."
    >
      {/* Stored as gpsr.manufacturer for the server's sake; it is the seller's name. */}
      <Field label="Seller name" helper="Business name only, e.g. Belioras – Online Boutique.">
        <input {...register("gpsrManufacturer")} />
      </Field>
      <div>
        <p className="input-label">Registered address</p>
        <AddressFields register={register} prefix="gpsr" />
      </div>
      <Field label="Compliance email" error={errors.gpsrEmail?.message}>
        <input type="email" {...register("gpsrEmail")} />
      </Field>
    </Panel>
  );
}

const NETWORKS = [
  { name: "instagram", label: "Instagram", Icon: InstagramIcon, example: "https://instagram.com/belioras" },
  { name: "facebook", label: "Facebook", Icon: FacebookIcon, example: "https://facebook.com/belioras" },
  { name: "pinterest", label: "Pinterest", Icon: PinterestIcon, example: "https://pinterest.com/belioras" },
  { name: "tiktok", label: "TikTok", Icon: TikTokIcon, example: "https://tiktok.com/@belioras" },
];

/** One row per network: its icon, as in the footer, then the profile link. */
export function SocialPanel({ register, watch }) {
  return (
    <Panel title="Social" hint="Links to your profiles, shown as icons in the footer. Leave one empty to hide its icon.">
      <ul className="grid gap-3 sm:grid-cols-2">
        {NETWORKS.map(({ name, label, Icon, example }) => {
          const set = Boolean(watch?.(name)?.trim());
          return (
            <li key={name}>
              <label className="flex items-center border border-umber-100 bg-white transition-colors focus-within:border-espresso">
                <span
                  title={label}
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center border-r border-umber-100 transition-colors",
                    set ? "bg-espresso text-gold-400" : "bg-ivory-100 text-espresso-soft",
                  )}
                >
                  <Icon className="size-[18px]" />
                  <span className="sr-only">{label}</span>
                </span>
                <input
                  {...register(name)}
                  inputMode="url"
                  placeholder={example}
                  className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[13px] text-espresso outline-none placeholder:text-espresso/35"
                />
              </label>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
