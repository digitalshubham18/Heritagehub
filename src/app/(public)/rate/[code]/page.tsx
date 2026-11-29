"use client";
import { useParams } from "next/navigation";
import { api, useApi } from "@/lib/hooks";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";

/** The page behind the "Rate your visit" link sent to the visitor's phone. No sign-in needed. One review per visit: after submitting it is shown locked. */
export default function RateVisit() {
  const { code } = useParams<{ code: string }>();
  const { data, error, reload } = useApi<any>(`/api/rate/${encodeURIComponent(code)}`);
  if (error) return <div className="mx-auto max-w-xl px-4 py-10"><ErrorState message={error} onRetry={reload} /></div>;
  if (!data) return <div className="mx-auto max-w-xl px-4 py-10"><PageSkeleton /></div>;
  const d = data.destination;
  return (
    <div className="mx-auto w-full max-w-4xl px-2 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 sm:px-4 sm:pt-8">
      <ReviewForm site={{ name: d.name, slug: d.slug, type: d.type, photo: d.photo, place: d.place }} visitDate={data.visitDate} existing={data.mine}
        onSubmit={async (v) => { await api(`/api/rate/${encodeURIComponent(code)}`, { body: v }); }} />
    </div>
  );
}
