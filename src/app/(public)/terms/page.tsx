import { LegalPage } from "@/components/legal-page";
import { LEGAL as L } from "@/lib/legal";
export const metadata = { title: "Terms of Use" };
export default function Terms() {
  return <LegalPage eyebrow="The rules" title="Terms of Use" sub="Please read these before you book." sections={[
    { h: "Agreeing to these terms", p: [`By using ${L.company} or creating an account you agree to these terms and to our Privacy Policy. If you do not agree, please do not use the service.`] },
    { h: "Your account", list: ["Give true details and keep your password private.", "You are responsible for what happens under your account.", "Tell us at once if you think someone else has used it.", "Administrator, operator and staff accounts are created by us and may not be shared."] },
    { h: "Bookings and tickets", list: ["A booking is confirmed only after payment is confirmed. Then your QR ticket is issued.", "Each ticket is for the site, date, time slot and number of visitors shown on it.", "You must arrive within the entry window shown for your slot. Outside it, gate staff may move you to a later slot or refuse entry.", "Gate staff may check your ticket and, where needed, ask for ID that matches the visitor details.", "Tickets can be passed on only by using the transfer option in the service. Selling tickets for more than their price is not allowed.", "Site rules, safety directions and opening hours of each site apply to your visit."] },
    { h: "Prices and payment", list: ["Prices, taxes and any fees are shown before you pay.", "Online payments are handled by our payment provider.", "Where UPI payment is offered, your booking waits until our team checks the payment, and we may reject a payment we cannot find."] },
    { h: "Cancellations and refunds", p: ["Our Cancellation and refunds page explains when and how you can cancel and get money back."] },
    { h: "Donations", p: ["Donations to a site's upkeep are optional. They are separate from tickets, are not part of the GST invoice, and are not refunded with a ticket. You get an acknowledgement email, not a tax-exemption receipt."] },
    { h: "Passes, parking and group visits", p: ["Season passes, parking reservations and group visits have extra conditions, which are shown when you book them. If they differ from these terms, the extra conditions apply."] },
    { h: "What you must not do", list: ["Use the service to harm others or break the law.", "Try to get into other people's accounts, or interfere with the service or its security.", "Use bots or scripts to book large numbers of slots.", "Give false visitor details or misuse concession prices."] },
    { h: "Crowd forecasts and content", p: ["Crowd forecasts, wait times and ratings are estimates and may be wrong. Sample or demonstration data may appear while the service is being set up. 3D models and photos belong to their creators and are shown under their licences, with credit."] },
    { h: "Our responsibility", p: ["We work to keep the service available and accurate, but we cannot promise it will always run without errors. To the extent the law allows, we are not responsible for losses from things outside our control, such as site closures, weather or network failures. Nothing here limits rights you have under consumer law."] },
    { h: "Ending your account", p: ["You can erase your account at any time from Your data. We may suspend an account that breaks these terms or puts others at risk."] },
    { h: "Changes and law", p: ["We may update these terms and will change the date above. These terms are governed by the laws of India, and courts there handle disputes."] },
    { h: "Contact", p: [`${L.company}, ${L.address}. Email: ${L.supportEmail}.`] },
  ]} />;
}