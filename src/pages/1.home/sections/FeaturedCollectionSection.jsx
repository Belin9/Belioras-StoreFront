/* Page: Home - FeaturedCollectionSection */
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { useAsyncData } from "../../../hooks/useAsyncData";
import { useContentVersion } from "../../../context/ContentContext";
import { useLanguage } from "../../../context/LanguageContext";
import { getFeaturedCollection } from "../../../services/catalog/catalogApi";
import { cn } from "../../../utils/cn";

/* Grid and photo shape for however many pieces the collection holds */
const LAYOUT = {
  1: { grid: "grid-cols-1", photo: "aspect-[16/9]" },
  2: { grid: "grid-cols-2", photo: "aspect-[4/5]" },
  3: { grid: "grid-cols-3", photo: "aspect-[3/4]" },
  4: { grid: "grid-cols-2 md:grid-cols-4", photo: "aspect-[3/4]" },
};

/**
 * A preview of the Featured Collection page, built only from the pieces that
 * page lists: one photo per piece, up to four, and no stock imagery. The whole
 * block links to that page. With nothing in the collection it is not shown.
 */
export default function FeaturedCollectionSection() {
  const version = useContentVersion();
  const { data } = useAsyncData(getFeaturedCollection, [version]);
  const { t } = useLanguage();

  const photos = (data?.products ?? []).filter((p) => p.images?.[0]).slice(0, 4);
  if (!photos.length) return null;

  const layout = LAYOUT[photos.length];

  // The heading sits above the photos, not on them: a label box laid over
  // the seam between four pictures read as an overlap, not a design.
  return (
    <section
      className="mx-auto max-w-[87.5rem] px-6 py-16 md:px-10 md:py-20"
      aria-labelledby="featured-collection-heading"
    >
      <Link to={data.url} className="group block">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className="eyebrow">{t("home.featuredKicker", "Curated for you")}</p>
            <h2 id="featured-collection-heading" className="mt-3 font-display text-3xl leading-tight text-espresso md:text-4xl">
              {t("home.featuredLine1", "Featured")} {t("home.featuredLine2", "Collection")}
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 border-b border-gold-500 pb-1 text-[12px] font-medium tracking-[0.08em] text-espresso transition-colors group-hover:text-gold-700">
            {t("home.featuredCta", "View the collection")}
            <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>

        <div className={cn("grid gap-3 md:gap-4", layout.grid)}>
          {photos.map((product) => (
            <span key={product.id} className="group/photo block overflow-hidden bg-ivory-300">
              <img
                src={product.images[0]}
                alt={product.name}
                loading="lazy"
                className={cn(
                  "w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/photo:scale-[1.04]",
                  layout.photo,
                )}
              />
            </span>
          ))}
        </div>
      </Link>
    </section>
  );
}
