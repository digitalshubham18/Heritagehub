"use client";
import { useEffect, useRef, useState } from "react";
import { Headphones, Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui";

/**
 * Audio guide: reads the site's story aloud with the device's own speech voice (free, no API, works offline once the page is loaded).
 * It reads the text shown on the page, in English. A recorded or translated guide can replace it later.
 */
export function AudioGuide({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle"), [rate, setRate] = useState(1);
  const [supported, setSupported] = useState(true), [part, setPart] = useState(0);
  const stop = useRef(false);
  useEffect(() => { setSupported(typeof window !== "undefined" && "speechSynthesis" in window); return () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }; }, []);
  const parts = [`${title}.`, ...paragraphs.filter(Boolean)];

  function speak(i: number) {
    if (stop.current || i >= parts.length) { setState("idle"); setPart(0); return; }
    setPart(i);
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.lang = "en-IN"; u.rate = rate;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang === "en-IN") || window.speechSynthesis.getVoices().find((x) => x.lang.startsWith("en"));
    if (v) u.voice = v;
    u.onend = () => speak(i + 1);
    u.onerror = () => { if (!stop.current) setState("idle"); };
    window.speechSynthesis.speak(u);
  }
  function play() {
    if (state === "paused") { window.speechSynthesis.resume(); setState("playing"); return; }
    window.speechSynthesis.cancel(); stop.current = false; setState("playing"); speak(0);
  }
  function pause() { window.speechSynthesis.pause(); setState("paused"); }
  function end() { stop.current = true; window.speechSynthesis.cancel(); setState("idle"); setPart(0); }

  if (!supported) return null;
  return (
    <div className="no-print flex flex-wrap items-center gap-3 rounded-xl border border-forest/15 bg-forest-50 px-4 py-3" role="group" aria-label="Audio guide">
      <Headphones className="h-5 w-5 text-forest" aria-hidden />
      <div className="min-w-[8rem] flex-1"><p className="text-sm font-medium">Audio guide</p><p className="text-xs text-ink/60" aria-live="polite">{state === "idle" ? "Listen to the story of this place." : `Part ${part + 1} of ${parts.length}`}</p></div>
      {state === "playing" ? <Button size="sm" variant="outline" onClick={pause}><Pause className="h-4 w-4" aria-hidden />Pause</Button> : <Button size="sm" onClick={play}><Play className="h-4 w-4" aria-hidden />{state === "paused" ? "Resume" : "Play"}</Button>}
      {state !== "idle" && <Button size="sm" variant="ghost" onClick={end}><Square className="h-4 w-4" aria-hidden />Stop</Button>}
      <label className="flex items-center gap-1 text-xs text-ink/70">Speed
        <select value={rate} onChange={(e) => setRate(Number(e.target.value))} disabled={state !== "idle"} className="h-8 rounded-lg border border-forest/25 bg-white px-1"><option value={0.8}>0.8×</option><option value={1}>1×</option><option value={1.25}>1.25×</option></select></label>
    </div>
  );
}
