import { GuideFrame } from "@/components/frames";

/** The sign-in check runs in the browser, per tab. Every guide API route also checks on the server that the request belongs to this guide. */
export default function GuideLayout({ children }: { children: React.ReactNode }) {
  return <GuideFrame>{children}</GuideFrame>;
}
