import { LegalPage } from "@/components/legal-page";
export const metadata = { title: "Cookies" };
export default function Cookies() {
  return <LegalPage eyebrow="Small files" title="Cookies and browser storage" sub="What we store on your device, and why." sections={[
    { h: "What we use", list: ["hh_session: keeps you signed in for up to 7 days. It cannot be read by scripts on the page.", "hh_goauth: a temporary cookie used for about 10 minutes while you sign in with Google.", "Tab sign-in (hh_tab_token): kept in your browser tab so one tab can use a different account. It disappears when you close the tab.", "Saved tickets: copies of your tickets stored in your browser so they open without internet.", "Offline cache: pages for staff tools may be cached by the browser so they keep working with a weak signal."] },
    { h: "What we do not use", p: ["We do not use advertising cookies and we do not use third-party tracking or analytics tools."] },
    { h: "Third parties", p: ["Some features load content from other companies, who may set their own cookies under their own policies: Razorpay (payment checkout), Google (sign-in) and Sketchfab (3D models)."] },
    { h: "Your choices", p: ["You can delete cookies and site data in your browser settings. If you do, you will be signed out and saved tickets on that device will be removed. Blocking the sign-in cookie means you cannot sign in."] },
  ]} />;
}