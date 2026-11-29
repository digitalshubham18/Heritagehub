"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, MessageCircle, ScanLine } from "lucide-react";
import { useApi, useUser } from "@/lib/hooks";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { TicketDesign } from "@/components/ticket-design";
import { TicketInvalid, TicketVerified } from "@/components/ticket-verified";
import { fmtDate, fmtTime } from "@/lib/utils";

/**
 * The page behind the ticket QR code and the email's "Open my ticket" button. No sign-in needed to see the ticket itself.
 * Visitors (and anyone else who opens the link) see only the actual ticket. The maroon "Ticket Verified / Entry Granted" card is for gate staff only:
 * it appears when a signed-in staff member, operator or admin opens the link, and in the staff scanner after a scan.
 */
export default function PublicTicket() {
  const { code } = useParams<{ code: string }>();
  const { data, error, reload } = useApi<any>(`/api/tickets/public/${encodeURIComponent(code)}`);
  const { user } = useUser();
  const isStaff = !!user && ["staff", "admin", "operator"].includes(user.role);
  if (error) return <div className="mx-auto max-w-xl space-y-4 px-4 py-8"><TicketInvalid message={error} /><p className="text-center text-sm"><button onClick={reload} className="mr-4 text-terracotta underline">Try again</button><Link href="/dashboard/tickets" className="text-terracotta underline">Sign in to see your tickets</Link></p></div>;
  if (!data) return <PageSkeleton />;
  const { booking: b, destination: x } = data;
  const typeText = (b.items || []).length ? b.items.map((i: any) => `${i.quantity} x ${i.name}`).join(", ") : `${b.quantity} ${b.quantity === 1 ? "ticket" : "tickets"}`;
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3 py-6 sm:px-4 sm:py-8">
      {isStaff && <>
        <TicketVerified name={x.name} place={[x.city, x.state].filter(Boolean).join(", ")} slug={x.slug} type={x.type} photos={x.images} quantity={b.quantity} checkedIn={b.checkedInCount || 0} ticketTypeText={typeText} dateText={fmtDate(b.date)} slotText={`${fmtTime(b.start)} to ${fmtTime(b.end)}`} reference={b.reference} />
        <div className="no-print rounded-2xl border border-forest/15 bg-white p-4 text-sm sm:flex sm:items-center sm:justify-between sm:gap-4">
          <p>You are signed in as gate staff, so you can see the verification card. Visitors only see the ticket below. Entry is recorded in the scanner, not by opening this page.</p>
          <Link href={`/staff/scan?code=${encodeURIComponent(b.reference)}`} className="mt-3 inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-forest px-4 text-ivory hover:bg-forest-700 sm:mt-0"><ScanLine className="h-4 w-4" aria-hidden />Open in gate scanner</Link>
        </div>
      </>}
      <TicketDesign name={x.name} place={[x.city, x.state].filter(Boolean).join(", ")} type={x.type} slug={x.slug} photo={x.images?.[0]} photos={x.images} unesco={x.unesco}
        dateText={fmtDate(b.date)} startText={fmtTime(b.start)} visitorsText={b.items?.length && b.items.every((i: any) => /adult/i.test(i.name || "")) ? `${b.quantity} Adult${b.quantity === 1 ? "" : "s"}` : `${b.quantity} ${b.quantity === 1 ? "visitor" : "visitors"}`} reference={b.reference} qr={data.qr} quantity={b.quantity} windowText={data.entryWindow}
        statusNote={b.checkedInCount > 0 ? `${b.checkedInCount} of ${b.quantity} already entered` : undefined} />
      <div className="no-print flex flex-wrap gap-3">
        <a href={`/api/tickets/public/${encodeURIComponent(code)}/pdf`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-forest px-4 text-sm text-ivory hover:bg-forest-700"><Download className="h-4 w-4" aria-hidden />Download PDF ticket</a>
        {data.whatsappLink && <a href={data.whatsappLink} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1f8f4d] px-4 text-sm text-white hover:opacity-90"><MessageCircle className="h-4 w-4" aria-hidden />Get my guidelines on WhatsApp</a>}
        <Link href={`/login?next=${encodeURIComponent("/dashboard/tickets")}`} className="inline-flex h-10 items-center rounded-lg border border-forest/30 px-4 text-sm text-forest hover:bg-forest-50">Sign in to manage this booking</Link>
      </div>
      <section aria-labelledby="gl" className="rounded-2xl border border-forest/10 bg-white p-5"><h2 id="gl" className="text-2xl">Visit guidelines</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">{data.guidelines.map((g: string) => <li key={g}>{g}</li>)}</ul>
        <p className="mt-4 text-xs text-ink/60">One entry per visitor. Gate staff scan the QR above, so keep it ready with a valid photo ID.</p></section>
    </div>
  );
}
