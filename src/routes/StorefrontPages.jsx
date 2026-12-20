/* Storefront Pages Loaded On Demand */
import { lazy } from "react";

/**
 * Loaded when first visited: most shoppers never open these, so they stay
 * out of the first download. Home, shop, menu pages and products are imported
 * directly in StorefrontRoutes and load at once. Kept in their own module, as
 * the dashboard's are (DashboardPages.jsx), so fast refresh keeps working.
 */
export const CheckoutPage = lazy(() => import("../pages/checkout/CheckoutPage"));
export const CheckoutConfirmation = lazy(() => import("../pages/checkout/Confirmation"));
export const PaymentReturn = lazy(() => import("../pages/checkout/PaymentReturn"));
export const FAQPage = lazy(() => import("../pages/FAQ/faq"));
export const AboutUsPage = lazy(() => import("../pages/customer-support/about-us"));
export const ContactUsPage = lazy(() => import("../pages/customer-support/contact-us"));
export const OrderTrackingPage = lazy(() => import("../pages/customer-support/order-tracking"));
export const HairLengthGuidePage = lazy(() => import("../pages/customer-support/hair-length-guide"));
export const ShoeSizeGuidePage = lazy(() => import("../pages/customer-support/shoe-size-guide"));
export const SizeGuidePage = lazy(() => import("../pages/customer-support/size-guide"));
export const PrivacyPolicyPage = lazy(() => import("../pages/legal/privacy-policy"));
export const TermsOfServicePage = lazy(() => import("../pages/legal/terms-of-service"));
export const CookiePolicyPage = lazy(() => import("../pages/legal/cookie-policy"));
export const ImpressumPage = lazy(() => import("../pages/legal/impressum"));
export const ShippingPolicyPage = lazy(() => import("../pages/legal/shipping-policy"));
export const ReturnAndRefundPolicyPage = lazy(() => import("../pages/legal/return-and-refund-policy"));
export const NewsletterConfirmPage = lazy(() => import("../pages/newsletter/confirm"));
export const NewsletterUnsubscribePage = lazy(() => import("../pages/newsletter/unsubscribe"));
export const AccountLayout = lazy(() => import("../customerDashboard/AccountLayout"));
export const AccountProfile = lazy(() => import("../customerDashboard/pages/1.profile/profile"));
export const AccountOrders = lazy(() => import("../customerDashboard/pages/2.orders/orders"));
export const AccountOrderDetail = lazy(() => import("../customerDashboard/pages/2.orders/order-detail"));
export const AccountWishlist = lazy(() => import("../customerDashboard/pages/3.wishlist/wishlist"));
export const AccountWardrobe = lazy(() => import("../customerDashboard/pages/6.wardrobe/wardrobe"));
export const AccountAddresses = lazy(() => import("../customerDashboard/pages/4.addresses/addresses"));
export const AccountSettings = lazy(() => import("../customerDashboard/pages/5.settings/settings"));
