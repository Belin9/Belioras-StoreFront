/* Storefront Component: SizeChartHowTo */
import SizeChartFigure from "./SizeChartFigure";
import FootFigure from "./figures/FootFigure";

/** The picture beside the steps: the body photo or the foot. */
function Figure({ kind, figureSrc }) {
  if (kind === "footwear") return <FootFigure />;
  return <SizeChartFigure src={figureSrc} />;
}

export default function SizeChartHowTo({ steps, kind = "garment", showFigure = true, figureSrc }) {
  return (
    <div className="grid gap-8 sm:grid-cols-[auto_1fr] sm:items-start">
      {showFigure && (
        <div className="mx-auto sm:mx-0">
          <Figure kind={kind} figureSrc={figureSrc} />
        </div>
      )}

      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.term} className="flex gap-3 text-[13px] leading-relaxed">
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brown-50 text-[11px] font-semibold tabular-nums text-espresso"
            >
              {i + 1}
            </span>
            <span className="text-espresso-soft">
              <strong className="font-semibold text-espresso">{step.term}. </strong>
              {step.text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
