import { Clock, CreditCard, Gift, Globe, Heart, Info, Leaf, RotateCcw, Shield, Sparkles, Star, Truck } from "lucide-react";

/** The icons staff can pick for a trust line in Dashboard › Product page. */
export const TRUST_ICONS = { globe: Globe, return: RotateCcw, shield: Shield, truck: Truck, star: Star };

export const TRUST_ICON_LABELS = { globe: "Globe", return: "Returns arrow", shield: "Shield", truck: "Truck", star: "Star" };

/** The icons staff can pick for a row they add themselves to the product page. */
export const ROW_ICONS = { info: Info, card: CreditCard, truck: Truck, return: RotateCcw, globe: Globe, clock: Clock, gift: Gift, heart: Heart, sparkles: Sparkles, shield: Shield, leaf: Leaf };

export const ROW_ICON_LABELS = {
  info: "Information",
  card: "Payment card",
  truck: "Truck",
  return: "Returns arrow",
  globe: "Globe",
  clock: "Clock",
  gift: "Gift",
  heart: "Heart",
  sparkles: "Sparkles",
  shield: "Shield",
  leaf: "Leaf",
};
