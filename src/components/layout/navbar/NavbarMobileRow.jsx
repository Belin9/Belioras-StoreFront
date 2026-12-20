/* Mobile Navbar Row */
import { Link } from "react-router-dom";
import { Heart, Menu, ShoppingBag } from "lucide-react";

import Logo from "./Logo";
import CurrencySelector from "../../common/CurrencySelector";
import { useWishlist } from "../../../context/WishlistContext";
import { cn } from "../../../utils/cn";

// 44px touch targets, 40px on the narrowest phones so the wordmark keeps its room.
const ICON = "relative flex size-11 max-[359px]:size-10 items-center justify-center rounded-full text-current transition-opacity hover:opacity-70 liquid-hover";
const BADGE = "absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gold-500 text-[10px] font-semibold text-espresso";

// 1fr_auto_1fr, matching the desktop row: the two side columns are always
// equal, so the wordmark stays centred whatever the sides hold. Under
// auto_1fr_auto it drifted by the difference between them — 62px, at every
// width. Currency, the wishlist heart and the bag sit on the right (currency
// as its symbol on phones). Below 360px the sides go to
// auto_1fr_auto so the pickers keep their room; the logo shifts a few pixels.
export default function NavbarMobileRow({ cartCount, onOpenMenu, onOpenCart }) {
  const { count: saved } = useWishlist();
  return (
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center max-[359px]:grid-cols-[auto_1fr_auto] gap-2 px-4 py-3 sm:px-6 lg:hidden">
      <div className="flex items-center justify-start">
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-full text-current transition-opacity hover:opacity-70 liquid-hover"
          aria-label="Open menu"
          onClick={onOpenMenu}
        >
          <Menu className="liquid-icon size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex justify-center">
        <Logo />
      </div>

      <div className="flex items-center justify-end">
        <CurrencySelector compact />
        <Link to="/account/wishlist" className={ICON} aria-label={`Wishlist, ${saved} items`} title="Wishlist">
          <Heart className={cn("liquid-icon size-5", saved > 0 && "fill-gold-500 text-gold-500")} aria-hidden="true" />
          {saved > 0 && <span className={BADGE}>{saved}</span>}
        </Link>
        <button type="button" className={ICON} aria-label={`Open cart, ${cartCount} items`} onClick={onOpenCart}>
          <ShoppingBag className="liquid-icon size-5" aria-hidden="true" />
          {cartCount > 0 && <span className={BADGE}>{cartCount}</span>}
        </button>
      </div>
    </div>
  );
}
