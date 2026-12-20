/* Storefront Component: SizeChartHairTable */
import SizeChartTable from "./SizeChartTable";

/** The chart photo from the client's original site: where each length falls, straight, wavy and curly. */
export const HAIR_CHART_IMAGE = "/images/hair-length-chart.jpeg";

/**
 * The Belioras hair length chart, as the client's original site showed it:
 * the photo of where each length falls, then length in inches and centimetres
 * with the number of bundles a full head takes.
 */
export function SizeChartHairLengths({ hair }) {
  const rows = (hair?.lengths ?? []).map((r) => [`${r.in}″`, r.cm ?? Math.round(r.in * 2.54), r.bundles ?? "—"]);

  return (
    <div className="space-y-5">
      <img
        src={HAIR_CHART_IMAGE}
        alt="Hair lengths from 10 to 48 inches shown on straight, wavy and curly hair"
        width={1280}
        height={853}
        loading="lazy"
        className="w-full border border-umber-50 bg-white"
      />
      <SizeChartTable columns={["Length", "CM", "Bundles"]} rows={rows} caption="Hair lengths in inches and centimetres, with bundles needed" />
      {hair?.note && <p className="text-[13px] leading-relaxed text-espresso-soft">{hair.note}</p>}
    </div>
  );
}
