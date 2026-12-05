
export const LEGAL = {
  company: "Heritagehub",
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME || "",
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "",

  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "shubraj2323@gmail.com",

  securityEmail:
    process.env.NEXT_PUBLIC_SECURITY_EMAIL ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "shubraj2323@gmail.com",

  privacyEmail:
    process.env.NEXT_PUBLIC_PRIVACY_EMAIL ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "shubraj2323@gmail.com",

  grievanceOfficer:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER || "Shubham Kumar",

  grievanceHours: "Monday to Friday, 10:00 AM to 6:00 PM IST",

  grievanceReply: "within 7 days",

  consumerComplaintReply: "within 1 month",

  refundTime: "5 to 7 working days after refund approval",

  updated: "6 December 2026",
};
