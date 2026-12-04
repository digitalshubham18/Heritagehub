"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/lib/hooks";
import { DashShell } from "./shell";
import { PageSkeleton } from "./ui";

/**
 * Checks who is signed in IN THIS TAB (cookie or tab token) and sends anyone who should not be here to the sign-in page.
 * This used to run on the server from the shared cookie, which made every tab of a browser the same person.
 */
function useGuard(roles: string[] | null) {
  const { user, loading } = useUser(), router = useRouter(), path = usePathname(), u: any = user;
  const bad = !loading && (!u || (!!roles && !roles.includes(u.role)));
  const enroll = !loading && !bad && !!u && !!roles && !!u.mustEnrollTwoFactor;
  useEffect(() => { if (bad) router.replace(`/login?next=${encodeURIComponent(path)}`); else if (enroll) router.replace("/account/security?required=1"); }, [bad, enroll, router, path]);
  return { u, ready: !!u && !bad && !enroll };
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  const { u, ready } = useGuard(["admin", "operator"]);
  if (!ready) return <PageSkeleton />;
  const admin = u.role === "admin";
  const items = [
    { href: "/admin", label: "d.overview", icon: "dash" },
    { href: "/admin/live", label: "d.live", icon: "radio" },
    ...(admin ? [{ href: "/admin/operators", label: "d.operators", icon: "building" }, { href: "/admin/models3d", label: "d.models3d", icon: "building" }] : []), { href: "/admin/erasure-requests", label: "d.erasure", icon: "list" },
    
    { href: "/admin/destinations", label: "d.destinations", icon: "building" }, { href: "/admin/heritage", label: "d.heritage", icon: "building" }, { href: "/admin/bookings", label: "d.bookings", icon: "list" },
    { href: "/admin/slots", label: "d.slots", icon: "clock" }, { href: "/admin/crowd", label: "d.crowd", icon: "gauge" },
    { href: "/admin/groups", label: "d.groups", icon: "groups" }, { href: "/admin/passes", label: "d.passes", icon: "pass" },
    { href: "/admin/parking", label: "d.parking", icon: "car" }, { href: "/admin/devices", label: "d.devices", icon: "device" },
    { href: "/admin/staff", label: "d.users", icon: "users" }, { href: "/admin/staff-activity", label: "d.staffact", icon: "activity" }, { href: "/admin/roster", label: "d.roster", icon: "calendar" }, { href: "/admin/attendance", label: "d.attendance", icon: "activity" }, { href: "/admin/pricing", label: "d.pricing", icon: "tag" }, { href: "/admin/lost-found", label: "d.lostfound", icon: "package" }, { href: "/admin/support", label: "d.support", icon: "support" }, { href: "/admin/loyalty", label: "d.loyalty", icon: "gift" }, { href: "/admin/incidents", label: "d.incidents", icon: "alert" }, { href: "/admin/announcements", label: "d.announce", icon: "megaphone" }, { href: "/admin/reports", label: "d.reports", icon: "chart" },
    { href: "/admin/arrival-report", label: "d.arrival", icon: "chart" }, { href: "/admin/settlements", label: "d.settlements", icon: "chart" }, { href: "/admin/upi-payments", label: "d.upipay", icon: "chart" }, { href: "/admin/reconcile", label: "d.reconcile", icon: "chart" }, ...(admin ? [{ href: "/admin/einvoice", label: "d.einvoice", icon: "list" }] : []), { href: "/admin/audit", label: "d.audit", icon: "list" }, { href: "/admin/closures", label: "d.closures", icon: "settings" }, { href: "/admin/guides", label: "d.guides", icon: "list" }, { href: "/admin/donations", label: "d.donations", icon: "chart" }, ...(admin ? [{ href: "/admin/status", label: "d.status", icon: "settings" }] : []), { href: "/dashboard", label: "d.myown", icon: "ticket" }, { href: "/admin/site-rules", label: "d.siterules", icon: "settings" }, { href: "/admin/settings", label: "d.settings", icon: "settings" },
  ];
  return <DashShell items={items} title={admin ? "d.admin" : "d.operator"} tone="admin" name={u.name}>{children}</DashShell>;
}

export function StaffFrame({ children }: { children: React.ReactNode }) {
  const { u, ready } = useGuard(["staff", "admin"]);
  if (!ready) return <PageSkeleton />;
  const items = [{ href: "/staff", label: "d.today", icon: "dash" }, { href: "/staff/scan", label: "d.scan", icon: "qr" }, { href: "/staff/counter", label: "d.counter", icon: "ticket" }, { href: "/staff/parking", label: "d.parking", icon: "car" }, { href: "/staff/occupancy", label: "d.occupancy", icon: "gauge" }, { href: "/staff/lookup", label: "d.lookup", icon: "search" }, { href: "/staff/shift", label: "d.shift", icon: "wallet" }, { href: "/staff/handover", label: "d.handover", icon: "swap" }, { href: "/staff/lost-found", label: "d.lostfound", icon: "package" }, { href: "/staff/roster", label: "d.roster", icon: "calendar" }, { href: "/staff/incidents", label: "d.incidents", icon: "alert" }, { href: "/staff/settings", label: "d.settings", icon: "settings" }];
  return <DashShell items={items} title="d.staff" tone="staff" name={u.name}>{children}</DashShell>;
}

export function TouristFrame({ children }: { children: React.ReactNode }) {
  const { u, ready } = useGuard(null);
  if (!ready) return <PageSkeleton />;
  const items = [
    { href: "/dashboard", label: "d.overview", icon: "dash" }, { href: "/dashboard/bookings", label: "d.bookings", icon: "list" },
    { href: "/dashboard/tickets", label: "d.tickets", icon: "ticket" }, { href: "/dashboard/passes", label: "d.mypasses", icon: "pass" }, { href: "/dashboard/groups", label: "d.groups", icon: "groups" }, { href: "/dashboard/parking", label: "d.myparking", icon: "car" }, { href: "/dashboard/payments", label: "d.payments", icon: "wallet" }, { href: "/dashboard/passport", label: "d.passport", icon: "stamp" }, { href: "/dashboard/loyalty", label: "d.loyalty", icon: "gift" }, { href: "/dashboard/support", label: "d.support", icon: "support" }, { href: "/dashboard/reviews", label: "d.reviews", icon: "star" }, { href: "/dashboard/profile", label: "d.profile", icon: "user" }, { href: "/dashboard/privacy", label: "d.privacy", icon: "user" },
  ];
  return <DashShell items={items} title="d.trips" tone="tourist" name={u.name}>{children}</DashShell>;
}

/** Local guides sign in with their own account. They see only the requests addressed to them. */
export function GuideFrame({ children }: { children: React.ReactNode }) {
  const { u, ready } = useGuard(["guide"]);
  if (!ready) return <PageSkeleton />;
  const items = [{ href: "/guide", label: "d.guidehome", icon: "dash" }, { href: "/guide/bookings", label: "d.guideupcoming", icon: "calendar" }, { href: "/guide/profile", label: "d.guideprofile", icon: "user" }];
  return <DashShell items={items} title="d.guiderole" tone="guide" name={u.name}>{children}</DashShell>;
}
