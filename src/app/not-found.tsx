import Link from "next/link";
import { Compass, Landmark } from "lucide-react";

export default function NotFound() {
  return (
    <main id="main" className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden bg-forest-900 px-4 text-center text-ivory">
      <div className="bg-jali-light absolute inset-0 opacity-70" aria-hidden />
      <div className="pointer-events-none absolute -left-20 top-10 h-80 w-80 animate-float-slow rounded-full bg-gold/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-96 w-96 animate-float-slow rounded-full bg-terracotta/25 blur-3xl [animation-delay:-6s]" aria-hidden />
      <div className="stagger relative max-w-md">
        <span className="mx-auto flex h-20 w-20 animate-float items-center justify-center rounded-3xl border border-white/25 bg-white/10 text-gold backdrop-blur"><Landmark className="h-10 w-10" aria-hidden /></span>
        <p className="mt-6 font-display text-8xl leading-none"><span className="text-gradient">404</span></p>
        <h1 className="no-bar mt-3 text-3xl">This path leads nowhere</h1>
        <p className="mt-3 text-ivory/80">The page you were looking for doesn't exist or has moved. Even the best explorers take a wrong turn.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/destinations" className="btn-shine inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-b from-[#CB6339] to-terracotta px-6 font-medium text-white shadow-lg transition hover:-translate-y-0.5"><Compass className="h-4 w-4" aria-hidden />Explore destinations</Link>
          <Link href="/" className="inline-flex h-12 items-center rounded-xl border border-white/30 bg-white/10 px-6 font-medium backdrop-blur transition hover:bg-white/20">Go home</Link>
        </div>
      </div>
    </main>
  );
}
