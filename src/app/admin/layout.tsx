import { AdminFrame } from "@/components/frames";

/** The sign-in check runs in the browser, per tab, so several accounts can be open at once. Every API route still checks authorization on the server. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminFrame>{children}</AdminFrame>;
}
