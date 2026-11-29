import { JobRun } from "@/models";
import { appUrl, isLocalAddress } from "./app-url";
import { JOBS } from "./jobs";
import { smtpFromEnv } from "./notify";
import { razorpayEnabled } from "./razorpay";
import { googleWalletConfigured } from "./wallet";

type Check = { key: string; label: string; state: "ok" | "warn" | "off"; detail: string };
const set = (k: string) => !!process.env[k]?.trim();

/** Which services are set up and whether the scheduled jobs ran recently. Never returns a secret, only "set" or "not set". */
export async function systemStatus() {
  const mail = [set("BREVO_API_KEY") && "Brevo", set("RESEND_API_KEY") && "Resend", smtpFromEnv() && "SMTP"].filter(Boolean) as string[];
  const app = appUrl(), localApp = isLocalAddress(app);
  const checks: Check[] = [
    { key: "email", label: "Email", state: mail.length ? "ok" : "warn", detail: mail.length ? `Providers, in order: ${mail.join(", ")}. Use Settings > Send test email to confirm.` : "No provider set (BREVO_API_KEY, RESEND_API_KEY or SMTP_*): tickets are not emailed." },
    { key: "payments", label: "Card, netbanking and UPI payments", state: razorpayEnabled() ? "ok" : "warn", detail: razorpayEnabled() ? "Razorpay is on: tickets are issued as soon as a payment is verified." : "Razorpay is off: the simulated gateway is used and typed UTR payments wait for a manager." },
    { key: "rzwebhook", label: "Razorpay webhook", state: !razorpayEnabled() ? "off" : set("RAZORPAY_WEBHOOK_SECRET") ? "ok" : "warn", detail: !razorpayEnabled() ? "Not needed while Razorpay is off." : set("RAZORPAY_WEBHOOK_SECRET") ? "Secret is set. Make sure the webhook URL is registered in the Razorpay dashboard." : "RAZORPAY_WEBHOOK_SECRET is missing: a payment made while the visitor closes the tab may not issue the ticket." },
    { key: "whatsapp", label: "WhatsApp guidelines reply (free)", state: set("WHATSAPP_TOKEN") && set("WHATSAPP_PHONE_ID") && set("WHATSAPP_VERIFY_TOKEN") && set("WHATSAPP_APP_SECRET") && set("WHATSAPP_BUSINESS_NUMBER") ? "ok" : "off", detail: set("WHATSAPP_BUSINESS_NUMBER") ? "Needs token, phone ID, verify token, app secret and business number all set." : "Not set up: tickets still have a free Share on WhatsApp button." },
    { key: "sms", label: "SMS", state: set("TWILIO_ACCOUNT_SID") && set("TWILIO_AUTH_TOKEN") && set("TWILIO_FROM") ? "ok" : "off", detail: "Optional. Text messages are skipped when Twilio is not set." },
    { key: "wallet", label: "Google Wallet", state: googleWalletConfigured() ? "ok" : "off", detail: "Optional. The Add to Google Wallet button shows an error until this is set." },
    { key: "cron", label: "Scheduled jobs secret (CRON_SECRET)", state: set("CRON_SECRET") ? "ok" : "warn", detail: set("CRON_SECRET") ? "Set. Your scheduler must call each job with the Authorization: Bearer header." : "Not set: no scheduled job can run." },
    { key: "appurl", label: "Site address (APP_URL)", state: localApp ? "warn" : "ok", detail: localApp ? `${app} only opens on the computer running the site. Ticket links, the QR code and \"Manage booking\" will NOT open on a phone. Set APP_URL to your public https:// address.` : `${app}. Ticket links and QR codes open on any phone.` },
    { key: "slotcheck", label: "Entry time check at the gate", state: process.env.DEMO_RELAX_SLOT_CHECK === "true" ? "warn" : "ok", detail: process.env.DEMO_RELAX_SLOT_CHECK === "true" ? "Demo mode: any time of day is accepted. Set DEMO_RELAX_SLOT_CHECK=false before going live." : "Enforced." },
    { key: "utr", label: "UTR confirmation", state: process.env.UPI_AUTO_CONFIRM === "true" ? "warn" : "ok", detail: process.env.UPI_AUTO_CONFIRM === "true" ? "UPI_AUTO_CONFIRM=true: any typed UTR confirms a ticket. Demos only." : "A manager must confirm typed UTR payments." },
  ];
  const now = Date.now();
  const jobs = [];
  for (const j of JOBS) {
    const last: any = await JobRun.findOne({ job: j.name }).sort({ createdAt: -1 }).lean();
    const age = last ? (now - new Date(last.createdAt).getTime()) / 60000 : null;
    const state = !last ? (j.optional ? "off" : "never") : !last.ok ? "failed" : age! > j.everyMin * 2.5 ? "late" : "ok";
    jobs.push({ name: j.name, label: j.label, everyMin: j.everyMin, state, lastAt: last?.createdAt || null, summary: last?.ok ? last.summary : undefined, error: last?.ok === false ? last.error : undefined });
  }
  return { checks, jobs };
}
