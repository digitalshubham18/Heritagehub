"use client";
import { useApi } from "@/lib/hooks";
import { Card, ErrorState, PageSkeleton } from "@/components/ui";

const TONE: Record<string, string> = { ok: "bg-emerald-100 text-emerald-900", warn: "bg-amber-100 text-amber-900", off: "bg-stone-100 text-ink/70", late: "bg-amber-100 text-amber-900", failed: "bg-red-100 text-red-900", never: "bg-red-100 text-red-900" };
const WORD: Record<string, string> = { ok: "OK", warn: "Needs attention", off: "Not set up", late: "Late", failed: "Failed", never: "Never ran" };

export default function StatusPage() {
  const { data, error, reload } = useApi<any>("/api/admin/status", { poll: 30000 });
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  return (
    <div className="space-y-5"><div><h1 className="text-3xl">System status</h1><p className="text-sm text-ink/70">What is set up, and when each scheduled job last ran. Secrets are never shown here, only whether they are set.</p></div>
      <Card className="divide-y divide-forest/10">{data.checks.map((c: any) => (
        <div key={c.key} className="flex flex-wrap items-start justify-between gap-2 p-4"><div className="min-w-0 flex-1"><p className="font-medium">{c.label}</p><p className="text-sm text-ink/70">{c.detail}</p></div>
          <span className={`rounded-full px-3 py-1 text-xs ${TONE[c.state]}`}>{WORD[c.state]}</span></div>))}</Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><caption className="p-4 text-left font-medium">Scheduled jobs</caption>
        <thead className="bg-forest-50 text-left"><tr>{["Job", "Should run", "Last run", "Result", ""].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{data.jobs.map((j: any) => (
          <tr key={j.name} className="border-t border-forest/10 align-top"><td className="p-3"><p>{j.label}</p><p className="font-mono text-xs text-ink/55">/api/cron/{j.name}</p></td>
            <td className="p-3">{j.everyMin >= 1440 ? "daily" : `every ${j.everyMin} min`}</td>
            <td className="p-3">{j.lastAt ? new Date(j.lastAt).toLocaleString("en-IN") : "never"}</td>
            <td className="p-3 text-xs text-ink/70">{j.error || j.summary || ""}</td>
            <td className="p-3"><span className={`rounded-full px-3 py-1 text-xs ${TONE[j.state]}`}>{WORD[j.state]}</span></td></tr>))}</tbody></table></Card>
    </div>
  );
}
