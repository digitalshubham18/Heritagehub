import Link from "next/link";
import { PageHero } from "@/components/cinematic";
import { LEGAL as L, } from "@/lib/legal";
import { LEGAL_LINKS } from "@/components/legal-page";
export const metadata = { title: "Help and FAQ" };

const FAQ: [string, string][] = [
  ["How do I book a ticket?", "Choose a destination, pick a date and time slot, add the visitors, and pay. Your QR ticket appears in Dashboard, My tickets as soon as the payment is confirmed."],
  ["Where is my ticket, and can I search for it?", "Open Dashboard, My tickets. Tickets are grouped into Today, Upcoming, Past and Cancelled, and you can search by site name, reference or date. Saved tickets also open without internet."],
  ["What is the entry window?", "Each ticket has an entry window around your slot time. Please arrive inside it. If you are early or late, you can change your slot in My tickets, or ask gate staff, who may move you to the next slot."],
  ["How do I cancel and get a refund?", "Cancel from My tickets before your visit. The rules and timing are explained on the Cancellation and refunds page."],
  ["How do I pay?", "Online payments use a secure checkout. Where UPI is offered, you enter the transaction reference and our team confirms the payment before the booking is confirmed."],
  ["Can I give my ticket to someone else?", "Yes, use the transfer option on your ticket. The other person must accept it. Please do not resell tickets."],
  ["What are season passes, parking and group visits?", "Season passes cover repeat visits to a site, parking can be reserved for your vehicle, and groups can ask for a combined booking. Each has its own page on the site."],
  ["I forgot my password.", "Use Forgot your password on the sign-in page. We email you a link to choose a new one. If you signed up with Google, you can keep using Continue with Google."],
  ["How do I turn on two-step sign-in?", "Open Account security from your account menu and follow the steps with an authenticator app. Save your recovery codes."],
  ["How do I see or erase my data?", "Open Dashboard, Your data. You can download your data or erase your account. If something blocks it, such as a visit still ahead, you can send a request for an administrator to review."],
  ["How do I contact you?", `Use the Contact page or write to ${L.supportEmail}. Please include your booking reference.`],
];

export default function Faq() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHero eyebrow="Help" title="Help and FAQ" sub="Quick answers to common questions." />
      <div className="mt-6 divide-y divide-forest/10 rounded-xl border border-forest/15 bg-white">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group p-4">
            <summary className="cursor-pointer list-none font-medium marker:hidden">{q}</summary>
            <p className="mt-2 leading-relaxed text-ink/80">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm">Still stuck? <Link className="text-terracotta underline" href="/contact">Contact us</Link>.</p>
      <nav aria-label="Other policies" className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-forest/15 pt-4 text-sm">
        {LEGAL_LINKS.map(([h, l]) => <Link key={h} href={h} className="text-terracotta underline">{l}</Link>)}
      </nav>
    </div>
  );
}