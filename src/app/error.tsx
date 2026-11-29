"use client";
import { RefreshCw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="relative isolate flex min-h-[70vh] items-center justify-center overflow-hidden px-4 text-center">
      <div className="pointer-events-none absolute -left-16 top-10 h-72 w-72 animate-float-slow rounded-full bg-terracotta/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 animate-float-slow rounded-full bg-gold/25 blur-3xl [animation-delay:-5s]" aria-hidden />
      <div className="stagger relative max-w-md rounded-3xl border border-forest/10 bg-white/90 p-8 shadow-lift backdrop-blur">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta-50 text-terracotta"><RefreshCw className="h-8 w-8" aria-hidden /></span>
        <h1 className="no-bar mt-5 text-3xl">Something went wrong</h1>
        <p className="mt-2 text-ink/70">We couldn't load this page. Check your connection and try again. Your booking and payment are not affected.</p>
        <button onClick={reset} className="btn-shine mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-b from-[#2a6048] to-forest px-6 font-medium text-ivory shadow-md transition hover:-translate-y-0.5">Try again</button>
      </div>
    </main>
  );
}
