"use client";
import { useApi } from "@/lib/hooks";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { RequestCard } from "@/components/guide-requests";
import { todayIST } from "@/lib/utils";

export default function GuideBookings() {
  const rq = useApi<any>("/api/guide/requests");
  if (rq.error) return <ErrorState message={rq.error} onRetry={rq.reload} />;
  if (!rq.data) return <PageSkeleton />;
  const items: any[] = rq.data.items, today = todayIST();
  const upcoming = items.filter((r) => r.status === "accepted" && r.date >= today);
  const history = items.filter((r) => !(r.status === "accepted" && r.date >= today) && !(r.status === "requested" && r.date >= today)).reverse();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">My bookings</h1>
      <section aria-labelledby="u"><h2 id="u" className="mb-3 text-xl">Upcoming visits</h2>{upcoming.length === 0 ? <p className="text-sm text-ink/65">No accepted visits coming up.</p> : <div className="space-y-3">{upcoming.map((r) => <RequestCard key={r._id} r={r} onDone={rq.reload} />)}</div>}</section>
      <section aria-labelledby="h"><h2 id="h" className="mb-3 text-xl">Earlier</h2>{history.length === 0 ? <p className="text-sm text-ink/65">Nothing here yet.</p> : <div className="space-y-3">{history.map((r) => <RequestCard key={r._id} r={r} onDone={rq.reload} />)}</div>}</section>
    </div>
  );
}
