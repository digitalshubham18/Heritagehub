import { ScrollProgress } from "@/components/scroll-progress";

/** A template (unlike a layout) is created again on every page change, so each page glides in instead of snapping. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <><ScrollProgress /><div className="page-enter">{children}</div></>;
}
