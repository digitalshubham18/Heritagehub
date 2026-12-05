import { LegalPage } from "@/components/legal-page";
import { LEGAL as L } from "@/lib/legal";
export const metadata = { title: "Cancellation and refunds" };
export default function Refunds() {
  return <LegalPage eyebrow="Changes of plan" title="Cancellation and refunds" sub="When you can cancel, and how you get your money back." sections={[
    { h: "If you cancel", p: ["You can cancel a confirmed booking from Dashboard, My tickets, before the visit. Each site sets its own cancellation rules, and the rules for your booking are shown when you book. The refund you get depends on those rules and on how early you cancel."] },
    { h: "If a site closes or we cancel", p: ["If a site or a time slot is closed by the site operator or by us, for example for safety, weather or an event, your booking is cancelled and you get a full refund of the ticket price."] },
    { h: "Failed or duplicate payments", p: ["If money was taken but no booking was confirmed, or you were charged twice for one booking, the extra amount is returned. Seats held for an unpaid booking are released after a short time."] },
    { h: "Changing your slot", p: ["If you will be early or late, you can change your slot yourself in My tickets when a later or earlier slot is open. Extra charges, if any, are shown before you confirm."] },
    { h: "How refunds are paid", p: [`Refunds go back to the original payment method. They usually reach you within ${L.refundTime} after approval, though your bank may take longer.`] },
    { h: "What is not refunded", list: ["Donations, which are separate from tickets.", "Tickets that were used, or where the visitor did not turn up and the slot was not cancelled in time. Unused seats may be released to other visitors.", "Any amount the site's rules say is not refundable, shown at booking."] },
    { h: "How to ask for help", p: [`If your refund is late or wrong, write to ${L.supportEmail} with your booking reference. If you are not happy with the answer, you can write to our Grievance Officer, whose details are in our Privacy Policy.`] },
  ]} />;
}