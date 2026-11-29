import crypto from "crypto";
import { appUrl } from "./app-url";
import { entryWindowText } from "./entry-window";
import { fmtTime } from "./utils";

/**
 * "Add to Google Wallet" link for a ticket, signed locally (no extra packages, no paid API).
 * One-time setup (free): Google Pay & Wallet Console > create an issuer > Google Wallet API > service account with a key.
 * Env: GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL, GOOGLE_WALLET_SA_KEY (the private key; \n written as \\n is fine), GOOGLE_WALLET_CLASS_ID (optional).
 * Until the issuer is approved for production, only test accounts you add in the console can save the pass.
 */
export const googleWalletConfigured = () => !!(process.env.GOOGLE_WALLET_ISSUER_ID && process.env.GOOGLE_WALLET_SA_EMAIL && process.env.GOOGLE_WALLET_SA_KEY);
const b64 = (v: Buffer | string) => Buffer.from(v).toString("base64url");

export function googleWalletLink(b: any, dest: any, code: string) {
  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID!, email = process.env.GOOGLE_WALLET_SA_EMAIL!, key = process.env.GOOGLE_WALLET_SA_KEY!.replace(/\\n/g, "\n");
  const classId = `${issuer}.${process.env.GOOGLE_WALLET_CLASS_ID || "heritagehub_ticket"}`;
  const origin = appUrl();
  const text = (id: string, header: string, body: string) => ({ id, header, body });
  const payload = {
    eventTicketClasses: [{ id: classId, issuerName: "HeritageHub", reviewStatus: "UNDER_REVIEW", eventName: { defaultValue: { language: "en-IN", value: dest?.name || "Heritage visit" } }, venue: { name: { defaultValue: { language: "en-IN", value: dest?.name || "" } }, address: { defaultValue: { language: "en-IN", value: [dest?.city, dest?.state].filter(Boolean).join(", ") || "India" } } }, hexBackgroundColor: "#1F4D3A" }],
    eventTicketObjects: [{
      id: `${issuer}.${String(b.reference).replace(/[^A-Za-z0-9_-]/g, "_")}`, classId, state: "ACTIVE",
      ticketHolderName: b.contact?.name || undefined, ticketNumber: b.reference,
      barcode: { type: "QR_CODE", value: code, alternateText: b.reference },
      textModulesData: [text("slot", "Slot", `${b.date}, ${fmtTime(b.start)} to ${fmtTime(b.end)}`), text("entry", "Entry window", entryWindowText(b.start, b.end)), text("visitors", "Visitors", String(b.quantity))],
    }],
  };
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64(JSON.stringify({ iss: email, aud: "google", typ: "savetowallet", iat: Math.floor(Date.now() / 1000), origins: [origin], payload }));
  const sig = crypto.createSign("RSA-SHA256").update(`${head}.${body}`).sign(key).toString("base64url");
  return `https://pay.google.com/gp/v/save/${head}.${body}.${sig}`;
}
