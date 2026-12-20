/* Customer Dashboard: AccountLayout */
import { Suspense } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LogOut } from "lucide-react";

import { useCustomerAuth } from "@/context/auth/useAuthRealm";
import { useCustomerSignOut } from "@/context/auth/useSignOut";
import { useLanguage } from "../context/LanguageContext";
import { accountMenuItems } from "../components/account/accountMenuItems";
import { cn } from "../utils/cn";

export default function AccountLayout() {
  const { user, isAdmin } = useCustomerAuth();
  const signOut = useCustomerSignOut();
  const { t } = useLanguage();

  // The same list the header dropdown and the mobile drawer render. This rail
  // kept its own copy, so adding Wardrobe reached both of those and not this.
  const nav = accountMenuItems({ t, isAdmin });

  const { pathname } = useLocation();

  return (
    <div
      className="px-6 pb-24 md:px-10"
      style={{ paddingTop: "calc(var(--header-height, 138px) + 2.5rem)" }}
    >
      <div className="mx-auto max-w-[87.5rem]">
        <header className="border-b border-umber-50 pb-6">
          <p className="eyebrow">Your account</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-espresso md:text-5xl">
            {user?.name?.split(" ")[0] ?? "Welcome"}
          </h1>
        </header>

        <div className="grid gap-10 pt-8 lg:grid-cols-[220px_1fr]">
          <aside>
            <nav aria-label="Account" className="flex flex-col">
              {nav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  // Overview would otherwise match every nested account route.
                  end={to === "/account"}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 border-b border-umber-50 py-3 text-[13px] tracking-[0.02em] transition-colors",
                      isActive ? "text-gold-700" : "text-espresso-soft hover:text-espresso",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn("size-4", isActive && "text-gold-700")}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}

              <button
                type="button"
                onClick={signOut}
                className="flex items-center gap-3 py-3 text-left text-[13px] text-espresso-soft transition-colors hover:text-error"
              >
                <LogOut className="size-4" strokeWidth={1.5} aria-hidden="true" />
                Sign out
              </button>
            </nav>

          </aside>

          {/* Keyed on the path so each page mounts fresh, rather than carrying
              the previous page's form state into the next one. */}
          <main key={pathname} className="min-w-0">
            <Suspense fallback={<div className="min-h-[40dvh]" aria-busy="true" />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
