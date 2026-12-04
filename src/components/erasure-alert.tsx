"use client";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useApi, useUser } from "@/lib/hooks";

/** Banner on the admin overview: how many account erasure requests are waiting. Platform admins only; hidden when there are none. */
export function ErasureRequestsAlert() {
  const me = useUser();
  const { data } = useApi<any>(me.user?.role === "admin" ? "/api/admin/erasure-requests?count=1" : null, { poll: 30000 });
  if (!data?.pending) return null;
  return (
    <Link href="/admin/erasure-requests" className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 hover:bg-amber-100">
      <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
      <span className="text-sm"><b>{data.pending}</b> account erasure request{data.pending > 1 ? "s" : ""} waiting for your decision. Review them</span>
    </Link>
  );
}