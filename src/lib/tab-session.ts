/**
 * One browser, several accounts at the same time.
 * The normal sign-in lives in a cookie, which every tab of the browser shares. If you sign in as a different person in another tab, the server
 * leaves that cookie alone and hands this tab its own token instead. The token is kept in sessionStorage, so it belongs to this tab only and ends
 * when the tab is closed, and every request from the tab carries it. Other tabs keep their own account. Signing out in one tab never signs out another.
 */
const KEY = "hh_tab_token";
export const NONE = "none"; // this tab was signed out on purpose, so it must not fall back to the shared cookie account

export const getTabToken = (): string | null => { try { return typeof window === "undefined" ? null : sessionStorage.getItem(KEY); } catch { return null; } };
export const setTabToken = (t: string) => { try { sessionStorage.setItem(KEY, t); } catch { /* storage blocked */ } };
export const clearTabToken = () => { try { sessionStorage.removeItem(KEY); } catch { /* storage blocked */ } };
export const hasTabSession = () => { const t = getTabToken(); return !!t && t !== NONE; };

/** Reads the session hint the server put in a response: a new tab token, or null meaning "this tab uses the shared cookie account again". */
export function applySessionHint(j: any) {
  if (!j || typeof j !== "object" || !("tabToken" in j)) return;
  if (typeof j.tabToken === "string") setTabToken(j.tabToken); else clearTabToken();
}

let installed = false;
/** Adds this tab's token to every same-site /api request, including plain fetch calls and file downloads. Runs once, as soon as the app code loads. */
export function installTabSession() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const orig = window.fetch.bind(window);
  const sameApi = (u: string) => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.pathname.startsWith("/api/"); } catch { return false; } };
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const t = getTabToken();
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (t && sameApi(url)) {
      const h = new Headers(init?.headers || (typeof input !== "string" && !(input instanceof URL) ? input.headers : undefined));
      if (!h.has("authorization")) h.set("authorization", `Bearer ${t}`);
      init = { ...init, headers: h };
    }
    return orig(input, init);
  };
  // A plain link to an /api file (CSV export, data download) cannot carry a header, so fetch it with the token and save the result.
  document.addEventListener("click", async (e) => {
    const t = getTabToken();
    if (!t || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || !sameApi(a.href)) return;
    e.preventDefault();
    try {
      const r = await fetch(a.href);
      if (!r.ok) { const j = await r.json().catch(() => ({})); alert(j.error || "The download failed. Please sign in again."); return; }
      const name = /filename="?([^";]+)"?/i.exec(r.headers.get("content-disposition") || "")?.[1] || a.getAttribute("download") || "download";
      const url = URL.createObjectURL(await r.blob()), l = document.createElement("a");
      l.href = url; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch { alert("The download failed. Please try again."); }
  }, true);
}
if (typeof window !== "undefined") installTabSession();
