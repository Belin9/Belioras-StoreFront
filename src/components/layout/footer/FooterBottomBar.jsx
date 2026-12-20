/* Copyright And Payment Marks */
import FooterPaymentMarks from "./FooterPaymentMarks";

// No fixed VAT line: the client will settle the VAT wording before launch.
export default function FooterBottomBar() {
  return (
    <div className="border-t border-espresso/10">
      <div className="container-main flex flex-col items-center gap-6 py-8 text-[11px] text-espresso/40 md:flex-row md:justify-between md:gap-8">
        <p className="order-2 tracking-wide md:order-none">© {new Date().getFullYear()} BELIORAS. All rights reserved.</p>
        <FooterPaymentMarks className="order-1 justify-center md:order-none" />
      </div>
    </div>
  );
}
