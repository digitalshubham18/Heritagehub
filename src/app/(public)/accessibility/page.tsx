import { LegalPage } from "@/components/legal-page";
import { LEGAL as L } from "@/lib/legal";
export const metadata = { title: "Accessibility" };
export default function Accessibility() {
  return <LegalPage eyebrow="For everyone" title="Accessibility" sub="Our aim is that everyone can book and visit." sections={[
    { h: "Our aim", p: ["We aim to follow the Web Content Accessibility Guidelines (WCAG) 2.1, level AA, so the site works with keyboards, screen readers and zoom."] },
    { h: "What we do", list: ["Forms have labels and error messages that screen readers can read.", "Pages can be used with a keyboard.", "Status messages are announced to assistive tools.", "We check pages with automated accessibility tests and fix what they find.", "The site is available in English and Hindi."] },
    { h: "Known limits", list: ["Interactive 3D models come from a third party and may not work fully with a screen reader. The page text describes the site as well.", "Some older PDF tickets and invoices may be hard to read with assistive tools."] },
    { h: "Need help or want to tell us about a problem?", p: [`Write to ${L.supportEmail} and tell us the page and what went wrong. If you need help booking for yourself or a companion, we are happy to assist.`] },
  ]} />;
}