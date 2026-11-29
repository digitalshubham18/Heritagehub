import Link from "next/link";
import { CalendarClock, QrCode, ShieldCheck, Users } from "lucide-react";
import { LoginSlides } from "./login-slides";

const PERKS = [
  [CalendarClock, "Pick a quiet time slot", "Seats and crowd forecast for every hour"],
  [QrCode, "One QR for the gate", "Scanned by staff in a second"],
  [ShieldCheck, "Secure and refundable", "Clear cancellation rules before you pay"],
] as const;

/** Full-screen sign-in: real heritage photos drift behind the page, a glass card holds the form, and the promise sits on the left. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; art?: string; footer?: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-[calc(100svh-4rem)] overflow-hidden bg-forest-900 text-ivory">
      <div className="absolute inset-0" aria-hidden><LoginSlides /></div>
      <div className="absolute inset-0 bg-gradient-to-r from-forest-900/90 via-forest-900/60 to-forest-900/45" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(217,164,65,.25),transparent_55%)]" aria-hidden />
      <div className="bg-jali-light absolute inset-0 opacity-60" aria-hidden />
      {Array.from({ length: 12 }, (_, k) => <span key={k} className="pointer-events-none absolute animate-float-slow rounded-full bg-gold/60 blur-[1px]" style={{ left: `${(k * 41 + 9) % 100}%`, top: `${(k * 59 + 5) % 95}%`, width: 3 + (k % 4) * 2, height: 3 + (k % 4) * 2, animationDelay: `${-(k * 1.9)}s`, animationDuration: `${11 + (k % 5) * 3}s`, opacity: 0.3 + (k % 3) * 0.2 }} aria-hidden />)}
      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.1fr_1fr] lg:py-14">
        <div className="stagger hidden lg:block">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[.22em] text-gold"><span className="h-px w-8 bg-gold" aria-hidden />HeritageHub</p>
          <p className="mt-4 font-display text-6xl leading-[1.03] drop-shadow-[0_4px_24px_rgba(0,0,0,.5)]">Walk into <span className="text-gradient">history</span>,<br />not a queue.</p>
          <p className="mt-5 max-w-md text-lg text-ivory/85">Timed tickets, honest crowd forecasts and one QR for the gate.</p>
          <ul className="mt-8 space-y-4">{PERKS.map(([Icon, h, d]) => <li key={h} className="flex items-center gap-4"><span className="glass-dark flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 text-gold"><Icon className="h-5 w-5" aria-hidden /></span><span><span className="block font-medium">{h}</span><span className="block text-sm text-ivory/70">{d}</span></span></li>)}</ul>
        </div>
        <div className="stagger mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-white/50 bg-ivory/95 p-6 text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)] backdrop-blur-xl sm:p-8">
            <h1 className="no-bar text-3xl sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-2 text-ink/70">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-sm text-ivory/90 [&_a]:text-gold [&_a]:underline">{footer}</div>}
        </div>
      </div>
      <p className="relative z-10 hidden items-center justify-center gap-2 pb-5 text-xs text-ivory/60 lg:flex"><Users className="h-3.5 w-3.5" aria-hidden />Join visitors planning calmer heritage visits</p>
    </div>
  );
}
export const AuthLink = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-terracotta underline">{children}</Link>;
