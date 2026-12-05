import Link from "next/link";
import { PageHero } from "@/components/cinematic";
import { LEGAL } from "@/lib/legal";

export type Section = { h: string; p?: string[]; list?: string[] };
export const LEGAL_LINKS = [["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/refund-policy", "Cancellation and refunds"], ["/security", "Security"], ["/cookies", "Cookies"], ["/accessibility", "Accessibility"], ["/faq", "Help and FAQ"]] as const;

export function LegalPage({ eyebrow, title, sub, sections }: { eyebrow: string; title: string; sub: string; sections: Section[] }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHero eyebrow={eyebrow} title={title} sub={sub} />
      <p className="mt-4 text-sm text-ink/60">Last updated: {LEGAL.updated}</p>
      <div className="mt-6 space-y-4 leading-relaxed">
        {sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="pt-4 text-2xl">{s.h}</h2>
            {s.p?.map((t, i) => <p key={i}>{t}</p>)}
            {s.list && <ul className="list-disc space-y-1 pl-6">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
          </section>
        ))}
      </div>
      <nav aria-label="Other policies" className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-forest/15 pt-4 text-sm">
        {LEGAL_LINKS.map(([h, l]) => <Link key={h} href={h} className="text-terracotta underline">{l}</Link>)}
      </nav>
    </div>
  );
}