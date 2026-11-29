/**
 * Visit guidelines shown on the ticket page, in the ticket email and PDF, and in WhatsApp messages.
 *
 * A visitor's list is built from layers, in this order, with duplicates removed:
 *   1. Before you go and at the gate (every site)
 *   2. Rules for well-known sites, then for the kind of site (fort, temple, museum...)
 *   3. Anything the site's manager typed in Admin > Destinations > Guidelines
 *   4. Courtesy and access lines (every site)
 * so a manager only has to add what is special about their site. The one-size-fits-all lines the demo data was seeded with are covered
 * below and are not repeated.
 *
 * These are general visitor rules for protected monuments in India. The notice board at the gate always has the final word.
 */
export const DEFAULT_GUIDELINES = [
  "Carry a valid government photo ID (Aadhaar, passport, driving licence or voter ID). Staff may ask to see it with the ticket",
  "Keep the QR on your phone with the screen brightness turned up, or carry a printout. Each QR admits the visitors on the booking, one entry each",
  "Reach the gate inside your entry window. Outside it, staff may move you to the next slot that has room",
  "Expect a security check at the entrance. Keep bags small: large bags, tripods, drones, sharp objects, tobacco, alcohol and outside food are not allowed",
  "Wear comfortable shoes and light, modest clothing. Carry a hat or umbrella and drinking water",
  "Do not climb on, lean on, touch, scratch or write on monuments, carvings or paintings",
  "Photography for personal use is generally fine outside; flash, tripods and drones are not. Follow the signs at each gallery or chamber",
  "Keep to the marked paths and stay out of roped-off or closed areas",
  "Do not litter. Use the bins provided",
  "Step-free routes, wheelchairs and help for senior visitors are available on request at the gate",
];

const BEFORE: string[] = DEFAULT_GUIDELINES.slice(0, 3);
const GATE: string[] = [DEFAULT_GUIDELINES[3]];
const KIND: Record<string, string[]> = {
  monument: [
    "Dress modestly and keep your voice low, especially at tombs and memorials",
    "Photography inside the main chamber may be restricted, and flash and tripods are not allowed. Follow the signs",
    "Do not touch the marble, inlay work or carved screens, and do not sit on platforms or railings",
    "Wear comfortable shoes, a hat and carry drinking water",
  ],
  fort: [
    "Expect a lot of walking, steps and slopes. Wear shoes with a good grip and carry drinking water",
    "Stay behind railings on ramparts and near edges, and keep children close",
    "Monkeys are common: do not feed or tease them, and keep food out of sight",
  ],
  temple: [
    "Dress modestly: cover shoulders and knees. Remove shoes where the signs ask you to",
    "Stone floors get very hot in the afternoon, so visit early or late and carry socks",
    "Do not touch or tap sculptures and pillars, and keep to the visitor path. The carvings are centuries old",
  ],
  museum: [
    "Large bags, umbrellas and food must be left at the cloakroom. Keep your token safe",
    "Photography without flash is allowed only where it is marked as permitted. Do not touch exhibits or cases",
    "Keep your voice low and stay behind the markers",
  ],
  archaeological: [
    "Wear shoes with a good grip and carry water. The ground can be uneven, with little shade",
    "Stay off ruins, walls and excavated areas, and never remove stones, pottery or any other object",
    "Structures that are closed stay closed. Follow the staff and the signs",
  ],
};
const SITE: Record<string, string[]> = {
  "taj-mahal": [
    "Only small items go inside: a small bag, water, a phone and a camera. Food, tripods, drones, tobacco and other electronic gadgets are not allowed",
    "Shoe covers or bare feet are required on the main mausoleum platform. Photography inside the mausoleum is not allowed",
    "Sunrise and late afternoon are the quietest. Allow extra time for the security queue at the gate",
  ],
  "agra-fort": ["Many parts are open-air with steps and slopes, so wear comfortable shoes and carry water"],
  "red-fort": [
    "There is a strict security check at the Lahori Gate, so allow extra time, especially on weekends and national holidays",
    "Leave luggage at your hotel: only a small bag is allowed, and sharp or flammable items are not",
  ],
  "amber-fort": [
    "The approach to the fort is a steep climb. Allow extra time and wear shoes with grip: the ramps and stone steps are polished and slippery",
  ],
  "qutub-minar": [
    "The Minar itself is not open for climbing. Enjoy it from the lawns and the ruins around it",
    "Do not lean on the Iron Pillar or climb on the ruins and old walls",
  ],
  "vittala-temple-hampi": [
    "The stone chariot and the musical pillars are fragile: look, but do not touch, tap or climb",
    "Hampi is hot and exposed. Visit before 10 am or after 4 pm and carry plenty of water and a hat",
    "The walk through the ruins is long, so wear comfortable shoes",
  ],
  "national-museum-delhi": [
    "The cloakroom is at the entrance for bags, umbrellas and food. Take only a small bag into the galleries",
    "Selfie sticks and tripods are not allowed",
  ],
};
const AFTER: string[] = [DEFAULT_GUIDELINES[8], DEFAULT_GUIDELINES[9]];

/** Lines from the old seed data and the old default list. They are covered above, so they are not repeated after the manager's own lines. */
const SEEDED = [
  "Carry a valid photo ID that matches your booking", "Tripods, drones and large bags are not permitted", "No food or smoking inside protected areas",
  "Dress modestly and keep to marked paths", "Entry is only during your booked time slot",
  "Carry a valid government photo ID and show the QR ticket at the gate", "Arrive inside your entry window; the gate may not admit you outside it",
  "Expect a security check at the entrance and keep bags small", "Wear comfortable shoes and a hat, and carry drinking water",
  "Follow the site's photography and drone rules, and do not climb or touch the monuments", "Keep the QR ticket on your phone, ready to scan, with the screen brightness up",
  "Staff at the gate can help visitors who need step-free access",
];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function guidelinesFor(dest: any): string[] {
  const type = String(dest?.type || "monument").toLowerCase(), slug = String(dest?.slug || "");
  const seeded = new Set(SEEDED.map(norm));
  const own: string[] = (dest?.guidelines || []).map((x: any) => String(x || "").trim()).filter((x: string) => x && !seeded.has(norm(x)));
  const all = [...BEFORE, ...GATE, ...(SITE[slug] || []), ...(KIND[type] || KIND.monument), ...own, ...AFTER];
  const seen = new Set<string>();
  return all.filter((g) => { const k = norm(g); if (seen.has(k)) return false; seen.add(k); return true; });
}
/** The site is shown as a UNESCO site when its own text says so (there is no separate flag in the data). */
export const isUnesco = (dest: any) => /UNESCO/i.test(`${dest?.shortDescription || ""} ${dest?.significance || ""}`);
