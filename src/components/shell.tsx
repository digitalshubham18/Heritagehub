"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, BarChart3, Building2, CarFront, Cpu, UsersRound, CalendarDays, ClipboardList, Gauge, Home, LayoutDashboard, LogOut, Menu, QrCode, Settings, Ticket, User, Users, X, Landmark, Clock4, Search, Wallet, Siren, Megaphone, Radio, Bell, Stamp, Star, Activity, Package, Tag, LifeBuoy, Gift, ArrowLeftRight } from "lucide-react";
import { api, useUser } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { clearSavedTickets } from "@/lib/saved-tickets";

const ICONS: Record<string, any> = { home: Home, ticket: Ticket, list: ClipboardList, user: User, dash: LayoutDashboard, qr: QrCode, gauge: Gauge, building: Building2, calendar: CalendarDays, clock: Clock4, users: Users, chart: BarChart3, settings: Settings, car: CarFront, device: Cpu, groups: UsersRound, pass: BadgeCheck, search: Search, wallet: Wallet, alert: Siren, megaphone: Megaphone, radio: Radio, bell: Bell, stamp: Stamp, star: Star, activity: Activity, package: Package, tag: Tag, support: LifeBuoy, gift: Gift, swap: ArrowLeftRight };

export function Logo({ light, iconClass }: { light?: boolean; iconClass?: string }) {
  return (<Link href="/" className="group flex items-center gap-2 font-display text-xl"><span className={cn("flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110", light ? "bg-white/15" : "bg-terracotta-50")}><Landmark className={cn("h-5 w-5", iconClass || "text-terracotta")} aria-hidden /></span><span className={cn("font-semibold tracking-tight", light ? "text-ivory" : "text-forest")}>Heritage<span className={light ? "text-gold" : "text-terracotta"}>Hub</span></span></Link>);
}

export function PublicNav() {
  const { user } = useUser();
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false), [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  useEffect(() => { const on = () => setScrolled(window.scrollY > 8); on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on); }, []);
  const links = [["/destinations", t("nav.destinations")], ["/heritage", "Heritage directory"], ["/plan", t("nav.plan")], ["/passes", t("d.passes")], ["/crowd-status", t("nav.crowd")], ["/about", t("nav.about")], ["/contact", t("nav.contact")]];
  const langBtn = <button onClick={() => setLang(lang === "en" ? "hi" : "en")} lang={lang === "en" ? "hi" : "en"} className="rounded-lg border border-forest/25 px-2.5 py-1.5 text-sm hover:bg-forest/10" aria-label={lang === "en" ? "हिन्दी में देखें" : "View in English"}>{t("nav.lang")}</button>;
  const home = user?.role === "admin" ? "/admin" : user?.role === "staff" ? "/staff" : user?.role === "guide" ? "/guide" : "/dashboard";
  const logout = async () => { try { navigator.serviceWorker?.controller?.postMessage("clear"); } catch { /* no service worker */ } clearSavedTickets(); await api("/api/auth/logout", { method: "POST", body: {} }); toast.success("Signed out"); router.push("/"); router.refresh(); location.reload(); };
  return (
    <header className={cn("glass sticky top-0 z-40 border-b transition-all duration-300 pt-[env(safe-area-inset-top)]", scrolled ? "border-forest/15 shadow-card" : "border-transparent")}>
      <div className={cn("mx-auto flex max-w-6xl items-center justify-between px-4 transition-all duration-300", scrolled ? "h-14" : "h-16")}>
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm md:flex">
          {links.map(([h, l]) => <Link key={h} href={h} aria-current={path === h || path.startsWith(h + "/") ? "page" : undefined} className="nav-link font-medium text-ink/85 transition-colors hover:text-terracotta aria-[current=page]:text-terracotta">{l}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (<><Link href={home} className="rounded-lg bg-forest px-3 py-2 text-sm text-ivory hover:bg-forest-700">{t("nav.account")}</Link><button onClick={logout} className="rounded-lg px-3 py-2 text-sm hover:bg-forest/10">{t("nav.signout")}</button></>)
            : (<><Link href="/login" className="rounded-lg px-3 py-2 text-sm hover:bg-forest/10">{t("nav.signin")}</Link><Link href="/register" className="btn-shine rounded-xl bg-gradient-to-b from-[#CB6339] to-terracotta px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">{t("nav.register")}</Link></>)}
          {langBtn}
        </div>
        <div className="flex items-center gap-1 md:hidden">{langBtn}<button className="rounded p-2" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
      </div>
      {open && (<div className="animate-slide-down space-y-1 border-t border-forest/10 bg-ivory/95 px-4 py-3 md:hidden">
        {links.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block rounded px-2 py-2 hover:bg-forest/10">{l}</Link>)}
        {user ? <><Link href={home} onClick={() => setOpen(false)} className="block rounded px-2 py-2 font-medium">My account</Link><button onClick={logout} className="block w-full rounded px-2 py-2 text-left">Sign out</button></>
          : <><Link href="/login" className="block rounded px-2 py-2">Sign in</Link><Link href="/register" className="block rounded px-2 py-2 font-medium text-terracotta">Create account</Link></>}
      </div>)}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest-900 text-ivory/80">
      <svg aria-hidden viewBox="0 0 1440 40" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full text-ivory"><path d="M0 0h1440v8c-60 20-120 28-180 14-70-17-120-22-200-6s-140 20-210 4S690 6 610 14 450 38 360 28 180 6 0 22z" fill="currentColor" /></svg>
      <div className="bg-jali-light pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 animate-float-slow rounded-full bg-gold/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-10 pt-16 md:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
        <div><Logo light /><p className="mt-4 max-w-xs text-sm leading-relaxed">Timed tickets and honest crowd forecasts for India's heritage sites. Walk into history, not a queue.</p></div>
        <div className="text-sm"><p className="mb-3 font-display text-base text-ivory">Explore</p><ul className="space-y-2"><li><Link className="transition-colors hover:text-gold" href="/destinations">Destinations</Link></li><li><Link className="transition-colors hover:text-gold" href="/heritage">Heritage directory</Link></li><li><Link className="transition-colors hover:text-gold" href="/crowd-status">Crowd status</Link></li><li><Link className="transition-colors hover:text-gold" href="/plan">Plan a trip</Link></li></ul></div>
        <div className="text-sm"><p className="mb-3 font-display text-base text-ivory">Company</p><ul className="space-y-2"><li><Link className="transition-colors hover:text-gold" href="/about">About</Link></li><li><Link className="transition-colors hover:text-gold" href="/contact">Contact</Link></li><li><Link className="transition-colors hover:text-gold" href="/passes">Season passes</Link></li><li><Link className="transition-colors hover:text-gold" href="/groups">Group visits</Link></li></ul></div>
        <p className="text-xs leading-relaxed text-ivory/60">Prototype notice: ticket prices, crowd predictions, ratings and booking data are sample and demonstration data. Payments are simulated. Always confirm current prices, hours and rules with the managing authority before travel.</p>
      </div>
      <div className="relative mx-auto max-w-6xl px-4 pb-8">
        <div className="ornament"><span className="h-1.5 w-1.5 rotate-45 bg-current" /></div>
        <nav aria-label="Legal" className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-ivory/70">
          {[["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/refund-policy", "Cancellation and refunds"], ["/security", "Security"], ["/cookies", "Cookies"], ["/accessibility", "Accessibility"], ["/faq", "Help and FAQ"]].map(([h, l]) => <Link key={h} href={h} className="transition-colors hover:text-gold">{l}</Link>)}
        </nav>
        <p className="mt-4 text-center text-xs text-ivory/50">&copy; {new Date().getFullYear()} HeritageHub. Made with care for India's heritage.</p>
      </div>
    </footer>
  );
}

type Item = { href: string; label: string; icon: string };
/** Shared dashboard chrome. `tone` gives tourist, staff, operator and admin areas their own identity. */
export function DashShell({ items, title, tone, name, children }: { items: Item[]; title: string; tone: "tourist" | "staff" | "admin" | "guide"; name: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const dark = tone !== "tourist";
  const [stamp, setStamp] = useState<{ hello: string; date: string } | null>(null);
  useEffect(() => { const d = new Date(), h = d.getHours(); setStamp({ hello: h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening", date: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) }); }, []);
  const side = tone === "admin" ? "bg-gradient-to-b from-forest-900 via-forest-900 to-[#16382a] text-ivory" : tone === "staff" ? "bg-gradient-to-b from-terracotta-600 to-[#7c3519] text-white" : tone === "guide" ? "bg-gradient-to-b from-maroon to-maroon-700 text-white" : "bg-white/85 text-ink border-r border-forest/10 backdrop-blur";
  const active = (h: string) => (h === items[0].href ? path === h : path === h || path.startsWith(h + "/"));
  const logout = async () => { try { navigator.serviceWorker?.controller?.postMessage("clear"); } catch { /* no service worker */ } await api("/api/auth/logout", { method: "POST", body: {} }); router.push("/login"); router.refresh(); };
  return (
    <div className="min-h-screen md:flex">
      <aside className={cn("relative md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col", side)}>
        {dark && <div className="bg-jali-light pointer-events-none absolute inset-0" aria-hidden />}
        <div className="relative flex items-center justify-between px-5 py-5 md:block"><Logo light={dark} iconClass={tone === "staff" || tone === "guide" ? "text-white" : undefined} /><p className={cn("hidden pt-2 text-xs font-medium md:inline-block", dark ? "text-white/70" : "text-ink/60")}><span className={cn("rounded-full px-2 py-0.5", dark ? "bg-white/15" : "bg-forest-50 text-forest")}>{t(title as any)}</span></p></div>
        <nav aria-label={t(title as any)} className="relative flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:gap-0.5 md:overflow-y-auto md:overflow-x-visible">
          {items.map((i) => { const Icon = ICONS[i.icon] || Home; const on = active(i.href); return (
            <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 hover:translate-x-0.5", on ? (dark ? "bg-white/15 font-medium shadow-inner" : "bg-gradient-to-r from-forest to-[#2a6048] text-ivory font-medium shadow-card") : dark ? "text-white/85 hover:bg-white/10" : "hover:bg-forest-50")}>
              {on && dark && <span className="absolute -left-3 top-2 hidden h-6 w-1 rounded-r bg-terracotta md:block" aria-hidden />}<span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 group-hover:scale-110", on ? "bg-white/20" : dark ? "bg-white/10 group-hover:bg-white/20" : "bg-forest-50 text-forest group-hover:bg-terracotta-50 group-hover:text-terracotta")}><Icon className="h-4 w-4" aria-hidden /></span>{t(i.label as any)}</Link>); })}
        </nav>
        <div className={cn("relative hidden border-t px-4 py-4 text-sm md:block", dark ? "border-white/15" : "border-forest/10")}>
          <div className="flex items-center gap-3"><span className={cn("flex h-10 w-10 items-center justify-center rounded-full font-display text-lg ring-2 ring-gold/70 ring-offset-2", dark ? "bg-white/20 ring-offset-transparent" : "bg-gradient-to-br from-forest to-[#2f6b52] text-ivory ring-offset-white")}>{name.trim()[0]?.toUpperCase()}</span><p className="min-w-0 truncate font-medium">{name}</p></div>
          <div className={cn("mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs", dark ? "text-white/80" : "text-ink/70")}><Link href="/" className="hover:underline">{t("d.public")}</Link><Link href="/account/security" className="hover:underline">{t("d.security")}</Link><button onClick={() => setLang(lang === "en" ? "hi" : "en")} lang={lang === "en" ? "hi" : "en"} className="hover:underline">{t("nav.lang")}</button><Link href="/login" className="hover:underline" title="Sign in as a different person in this tab only. Your other tabs stay signed in.">Add account (this tab)</Link><button onClick={logout} className="flex items-center gap-1 hover:underline"><LogOut className="h-3 w-3" aria-hidden />{t("d.signout")}</button></div>
        </div>
      </aside>
      <main id="main" data-area="dash" tabIndex={-1} className="relative min-w-0 flex-1 bg-[radial-gradient(900px_300px_at_20%_-5%,rgba(217,164,65,.18),transparent_70%),radial-gradient(700px_300px_at_90%_0%,rgba(184,83,46,.12),transparent_70%)] bg-transparent p-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none md:p-9"><div className="mx-auto max-w-6xl">
        {path !== items[0].href && (() => { const cur = items.find((i) => active(i.href)); if (!cur) return null; const Icon = ICONS[cur.icon] || Home; return (
          <div className={cn("relative isolate mb-6 overflow-hidden rounded-3xl p-5 text-white shadow-lift sm:p-6", tone === "admin" ? "bg-gradient-to-br from-forest-900 via-forest-900 to-[#1b4a38]" : tone === "staff" ? "bg-gradient-to-br from-terracotta-600 via-terracotta to-[#7c3519]" : tone === "guide" ? "bg-gradient-to-br from-maroon via-maroon to-maroon-700" : "bg-gradient-to-br from-forest-900 via-forest-900 to-[#2a6048]")}>
            <div className="bg-jali-light absolute inset-0 opacity-70" aria-hidden />
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 animate-float-slow rounded-full bg-gold/30 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 animate-float-slow rounded-full bg-white/10 blur-3xl [animation-delay:-6s]" aria-hidden />
            <div className="relative flex items-center gap-4">
              <span className="glass-dark flex h-14 w-14 shrink-0 animate-float items-center justify-center rounded-2xl border border-white/25 text-gold"><Icon className="h-7 w-7" aria-hidden /></span>
              <div className="min-w-0"><p className="truncate text-xs font-semibold uppercase tracking-[.2em] text-gold">{stamp ? `${stamp.hello}, ${name.split(" ")[0]}` : t(title as any)}</p><p className="mt-0.5 truncate font-display text-2xl sm:text-3xl">{t(cur.label as any)}</p></div>
              {stamp && <p className="ml-auto hidden shrink-0 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm backdrop-blur md:block">{stamp.date}</p>}
            </div>
          </div>); })()}
        {children}</div></main>
    </div>
  );
}
