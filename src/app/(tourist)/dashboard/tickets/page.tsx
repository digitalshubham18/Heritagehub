
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { savedTicketIds } from "@/lib/saved-tickets";
import { useApi } from "@/lib/hooks";
import { Button, Empty, ErrorState, PageSkeleton } from "@/components/ui";
import { TicketCard } from "@/components/ticket";
import { TransfersPanel } from "@/components/transfers-panel";
import { fmtDate, todayIST } from "@/lib/utils";

const PAGE = 6;

type SectionKey = "today" | "upcoming" | "past" | "cancelled";

const SECTIONS: {
  key: SectionKey;
  title: string;
  empty: string;
}[] = [
  {
    key: "today",
    title: "Today",
    empty: "No tickets for today.",
  },
  {
    key: "upcoming",
    title: "Upcoming",
    empty: "No upcoming tickets.",
  },
  {
    key: "past",
    title: "Past",
    empty: "No past tickets.",
  },
  {
    key: "cancelled",
    title: "Cancelled / Expired",
    empty: "No cancelled tickets.",
  },
];

export default function Tickets() {
  const { data, loading, error, reload } = useApi<any>(
    "/api/bookings?mine=1"
  );

  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | SectionKey>("all");
  const [shown, setShown] = useState<Record<string, number>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const today = todayIST();

  useEffect(() => {
    setSavedIds(savedTicketIds());
  }, [error]);

  const grouped = useMemo(() => {
    const term = q.trim().toLowerCase();

    const items: any[] = (data?.items || []).filter((b: any) => {
      if (!term) return true;

      const hay = [
        b.reference,
        b.destinationInfo?.name,
        b.contact?.name,
        b.date,
        b.date ? fmtDate(b.date) : "",
        b.start,
        b.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return term.split(/\s+/).every((w) => hay.includes(w));
    });

    // Initialize all ticket categories.
    const g: Record<SectionKey, any[]> = {
      today: [],
      upcoming: [],
      past: [],
      cancelled: [],
    };

    // Sort tickets by date and start time.
    const asc = (a: any, b: any) =>
      (a.date || "").localeCompare(b.date || "") ||
      (a.start || "").localeCompare(b.start || "");

    // Group tickets according to their status and date.
    for (const b of items) {
      if (["cancelled", "expired"].includes(b.status)) {
        g.cancelled.push(b);
      } else if (!["confirmed", "completed"].includes(b.status)) {
        continue; // Pending/created bookings are not tickets yet.
      } else if (b.status === "confirmed" && b.date === today) {
        g.today.push(b);
      } else if (b.status === "confirmed" && b.date > today) {
        g.upcoming.push(b);
      } else {
        // Completed tickets or confirmed tickets from earlier dates.
        g.past.push(b);
      }
    }

    // Sort today's and upcoming tickets chronologically.
    g.today.sort(asc);
    g.upcoming.sort(asc);

    // Show the most recent past tickets first.
    g.past.sort(
      (a, b) =>
        (b.date || "").localeCompare(a.date || "") ||
        (b.start || "").localeCompare(a.start || "")
    );

    // Show the most recently cancelled tickets first.
    g.cancelled.sort((a, b) =>
      (b.date || "").localeCompare(a.date || "")
    );

    return g;
  }, [data, today, q]);

  // Calculate the total number of tickets.
  const total = SECTIONS.reduce(
    (n, s) => n + grouped[s.key].length,
    0
  );

  // Show only sections containing tickets, unless a specific tab is selected.
  const visible = SECTIONS.filter((s) =>
    tab === "all" ? grouped[s.key].length > 0 : tab === s.key
  );

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">My tickets</h1>

      <TransfersPanel onChanged={reload} />

      {/* Search tickets */}
      <div className="relative max-w-xl">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
        />

        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setShown({});
          }}
          placeholder="Search by site name, reference, date or name"
          aria-label="Search my tickets"
          className="w-full rounded-full border border-forest/15 bg-white py-2.5 pl-10 pr-10 text-sm shadow-card outline-none focus:border-forest"
        />

        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setShown({});
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/60 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Ticket category tabs */}
      <div
        role="tablist"
        aria-label="Ticket sections"
        className="flex flex-wrap gap-1 rounded-full border border-forest/15 bg-white p-1 shadow-card sm:inline-flex"
      >
        {(
          [
            ["all", `All (${total})`],
            ...SECTIONS.map((s) => [
              s.key,
              `${s.title} (${grouped[s.key].length})`,
            ]),
          ] as [string, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k as any)}
            className={
              "rounded-full px-4 py-1.5 text-sm transition-colors " +
              (tab === k
                ? "bg-forest text-ivory"
                : "hover:bg-forest-50")
            }
          >
            {l}
          </button>
        ))}
      </div>

      {/* Offline tickets */}
      {error && savedIds.length ? (
        <>
          <p
            role="status"
            className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
          >
            You appear to be offline. Showing tickets saved on this device;
            their QR codes still work at the gate.
          </p>

          <div className="grid gap-6 xl:grid-cols-2">
            {savedIds.map((id) => (
              <TicketCard key={id} bookingId={id} />
            ))}
          </div>
        </>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <PageSkeleton />
      ) : total === 0 ? (
        q ? (
          <Empty title="No tickets match your search">
            Try a different site name, reference or date.
          </Empty>
        ) : (
          <Empty
            title="No tickets yet"
            action={
              <Link
                href="/destinations"
                className="rounded-lg bg-forest px-4 py-2 text-sm text-ivory"
              >
                Book a visit
              </Link>
            }
          >
            Confirmed bookings show a QR ticket here.
          </Empty>
        )
      ) : (
        // Display the selected ticket sections.
        visible.map((s) => {
          const list = grouped[s.key];
          const n = shown[s.key] || PAGE;

          return (
            <section
              key={s.key}
              aria-labelledby={"sec-" + s.key}
              className="space-y-4"
            >
              <h2 id={"sec-" + s.key} className="text-xl">
                {s.title}{" "}
                <span className="text-sm text-ink/60">
                  ({list.length})
                </span>
              </h2>

              {!list.length ? (
                <p className="text-sm text-ink/60">{s.empty}</p>
              ) : (
                <>
                  <div className="grid gap-6 xl:grid-cols-2">
                    {list.slice(0, n).map((b: any) => (
                      <TicketCard
                        key={b._id}
                        bookingId={b._id}
                      />
                    ))}
                  </div>

                  {list.length > n && (
                    <div className="text-center">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setShown({
                            ...shown,
                            [s.key]: n + PAGE,
                          })
                        }
                      >
                        Show more ({list.length - n} left)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
