/* Storefront Shell */
import { Suspense } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/Footer";
import FloatingActions from "@/components/layout/FloatingActions";
import FloatingLanguage from "@/components/layout/FloatingLanguage";
import CookieConsent from "@/components/layout/CookieConsent";
import BagSync from "@/components/layout/BagSync";

export default function StorefrontLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory-50 text-espresso">
      <Navbar />
      <main className="flex-1">
        {/* Less-visited pages load on first visit (StorefrontRoutes); the
            space stays open meanwhile so the footer doesn't jump up. */}
        <Suspense fallback={<div className="min-h-[70dvh]" aria-busy="true" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <FloatingActions />
      <FloatingLanguage />
      <CookieConsent />
      <BagSync />
    </div>
  );
}
