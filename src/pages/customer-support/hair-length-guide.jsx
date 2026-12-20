/* Page: Customer-support - hair-length-guide */
import PageShell, { Section } from "../../components/layout/PageShell";
import SizeChart from "../../components/storefront/sizeChart/SizeChart";

/**
 * The client's own hair length chart, as on her original site: the photo of
 * where each length falls on straight, wavy and curly hair, then the table of
 * lengths, centimetres and bundles. Edited in Dashboard → Sizes & Guides.
 */
export default function HairLengthGuidePage() {
  return (
    <PageShell
      eyebrow="Client care"
      title="Belioras Hair Length Chart"
      intro="Find your perfect length — straight, wavy or curly."
    >
      <Section title="Length visual guide">
        <SizeChart kind="hair" />
      </Section>

      <Section title="Before you order">
        <p>
          <strong>Hair cannot be returned once its packaging is opened</strong>, a hygiene rule
          under EU consumer law. Unopened and still sealed, it can be returned within fourteen
          days. Please check the length before you break the seal.
        </p>
        <p>
          Unsure which length to choose? Write to{" "}
          <a href="mailto:support@belioras.com">support@belioras.com</a> and our Customer Care
          team will gladly advise.
        </p>
      </Section>
    </PageShell>
  );
}
