import { StaffFrame } from "@/components/frames";

/** The sign-in check runs in the browser, per tab, so several accounts can be open at once. Every API route still checks authorization on the server. */
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <StaffFrame>{children}</StaffFrame>;
}
