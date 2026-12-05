import { LegalPage } from "@/components/legal-page";
import { LEGAL as L } from "@/lib/legal";
export const metadata = { title: "Security" };
export default function Security() {
  return <LegalPage eyebrow="Keeping you safe" title="Security" sub="How we protect your account, your tickets and your data." sections={[
    { h: "Your account", list: ["Passwords are stored only as one-way hashes. Nobody at HeritageHub can read your password.", "You can turn on two-step sign-in with an authenticator app, with recovery codes as a backup.", "Repeated wrong sign-in attempts are slowed down and blocked for a while.", "When you change your password, your other sessions are signed out.", "Google sign-in uses Google's standard secure flow and we never see your Google password.", "Changing your email needs your current password and a link sent to the new address."] },
    { h: "Your tickets", list: ["Every QR code is signed, so a made-up code does not work.", "Only our gate staff scanner shows a ticket as verified for entry.", "Tickets can be saved on your phone and work even when the network is poor."] },
    { h: "Your data", list: ["Data travels over encrypted connections (HTTPS).", "Two-step secrets and face templates are stored encrypted.", "Staff and operators see only what their role needs.", "Actions by administrators are written to an audit log.", "You can download your data or ask for your account to be erased."] },
    { h: "Payments", list: ["Online payments are taken on our payment provider's secure checkout.", "UPI payments are checked by our team against the amount and transaction reference before a booking is confirmed."] },
    { h: "Staying safe", list: ["Use a strong password that you do not use anywhere else.", "Turn on two-step sign-in in Account security.", "Do not share your ticket's QR code in public.", "We will never ask for your password or a one-time code by phone, email or message."] },
    { h: "Report a security problem", p: [`If you find a weakness, please write to ${L.securityEmail} with the details. Please do not look at other people's data, do not disrupt the service, and give us a reasonable time to fix the problem before telling others. We will reply and keep you updated.`] },
  ]} />;
}