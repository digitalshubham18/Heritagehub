/**
 * What each clickable part of the interactive 3D model says. The built-in model is simplified, so parts are named after the real feature they stand for.
 * Keep the facts general and well established; the page tells visitors to check the site's own information boards.
 */
export type PartInfo = { title: string; text: string };
export type PartSet = Record<string, PartInfo>;

const TAJ: PartSet = {
  tomb: { title: "The mausoleum", text: "The white marble tomb holds the cenotaphs of Mumtaz Mahal and Shah Jahan; the real graves lie in a quiet chamber below. Shah Jahan began it after Mumtaz Mahal died in 1631. The main tomb was finished around 1643 and the whole complex around 1653." },
  dome: { title: "The central dome", text: "The great dome is about 35 metres high and crowned by a finial. Four small domed pavilions (chhatris) around it repeat its shape, so the roofline looks balanced from every side." },
  minarets: { title: "The four minarets", text: "Each minaret is over 40 metres tall and built leaning slightly outwards. A common explanation is that, in an earthquake, they would fall away from the tomb instead of onto it." },
  plinth: { title: "The marble platform", text: "The tomb and its minarets stand on a raised square platform of marble. It lifts the building above the river plain and frames it against the sky." },
  gardens: { title: "The charbagh garden", text: "A Persian-style garden divided into four parts by water channels, a plan that echoes the gardens of paradise described in Islamic tradition." },
};
const FORT_GENERIC = (o: { walls: string; towers: string; palace: string; pavilion: string }): PartSet => ({
  walls: { title: "Outer walls", text: o.walls }, towers: { title: "Bastions and towers", text: o.towers },
  palace: { title: "Palace buildings", text: o.palace }, pavilion: { title: "Domed pavilions", text: o.pavilion },
});
const RED = FORT_GENERIC({
  walls: "The red sandstone walls run for about 2.5 km and give the Red Fort its name. It was built for Shah Jahan between 1638 and 1648 as the palace of his new capital, Shahjahanabad. On every Independence Day the Prime Minister raises the national flag from its ramparts.",
  towers: "Bastions along the walls gave defenders a wide view of the approaches and room for soldiers and guns. Several of the fort's gates, such as the Lahori Gate, are set between strong towers.",
  palace: "Inside stood the emperor's halls of public and private audience (the Diwan-i-Am and the Diwan-i-Khas), the royal apartments and gardens, all arranged along a water channel.",
  pavilion: "Delicate marble pavilions with domes and carved screens sat inside the red sandstone walls, a contrast of soft white stone against the strong red outer wall.",
});
const AGRA = FORT_GENERIC({
  walls: "The great red sandstone ramparts were built mainly for Akbar between 1565 and 1573. They enclose a city-like complex beside the Yamuna river and are among the finest fortifications of the Mughal period.",
  towers: "Strong bastions and a double wall with a moat made the fort hard to attack. The Amar Singh Gate is the entrance visitors use today.",
  palace: "Palaces from Akbar's time, such as the Jahangiri Mahal, are built in red sandstone. His grandson Shah Jahan later added graceful buildings in white marble inside the fort.",
  pavilion: "Shah Jahan's marble pavilions include the Musamman Burj, a tower from which the Taj Mahal can be seen. Tradition says he spent his last years confined in the fort, looking at it.",
});
const AMBER = FORT_GENERIC({
  walls: "Amber Fort's walls of sandstone and marble climb a hill above Maota Lake. Raja Man Singh I began the fort in 1592, and later rulers of Jaipur added to it over the next century or so.",
  towers: "Watchtowers and winding ramparts guarded the hill road. Visitors reach the main courtyard by a steep ramp, a route elephant rides have long followed.",
  palace: "The palace holds the Diwan-i-Am, the Sukh Niwas and the Sheesh Mahal, the hall of mirrors where tiny mirror pieces cover the walls and ceiling.",
  pavilion: "Domed chhatris and carved pavilions crown the terraces and give views over the lake and the Aravalli hills.",
});
const VITTALA: PartSet = {
  shrine: { title: "The main shrine and tower", text: "The Vittala Temple is mostly a work of the 16th century, under the Vijayanagara Empire, and was never completed or consecrated. It is dedicated to Vishnu, worshipped here as Vitthala." },
  hall: { title: "The Ranga Mantapa", text: "The assembly hall is famous for its carved pillars, called the musical pillars because tapping them is said to produce notes. Visitors are no longer allowed to tap them, to protect the stone." },
  chariot: { title: "The Stone Chariot", text: "The shrine in the courtyard is carved in the shape of a chariot. It is one of the best-known images of Hampi and appears on the back of the Indian 50 rupee note." },
  platform: { title: "The raised platform", text: "The temple stands on a high carved base, with steps and decorative friezes of elephants, horses and dancers running along it." },
};
const MUSEUM: PartSet = {
  halls: { title: "The galleries", text: "The National Museum opened in 1949, and its present building on Janpath has served it since the late 1950s. Its collection runs to over 200,000 objects covering some 5,000 years." },
  dome: { title: "The central dome", text: "A domed block marks the centre of the building. The galleries around it hold sculpture, bronzes, paintings, textiles, manuscripts, coins and weapons from across the subcontinent." },
  colonnade: { title: "The entrance colonnade", text: "A row of columns leads visitors in. Famous objects inside include the small bronze Dancing Girl from the Harappan city of Mohenjo-daro." },
};
const QUTUB: PartSet = {
  tower: { title: "The Qutub Minar", text: "A tapering tower about 72.5 metres tall with five storeys. Qutb ud-din Aibak began it around 1199 and his successor Iltutmish completed it. Its walls are fluted red sandstone, with bands of Quranic inscriptions." },
  top: { title: "The upper storeys", text: "The top storeys use marble as well as sandstone. They were rebuilt in the 14th century by Firoz Shah Tughlaq after lightning damaged the tower." },
  arcades: { title: "The Quwwat-ul-Islam mosque arcades", text: "Next to the tower are the cloisters of one of the earliest mosques in India, built with carved stone and pillars reused from older buildings on the site." },
  ironpillar: { title: "The Iron Pillar", text: "A pillar of iron about 7 metres tall, dating to roughly the 4th to 5th century CE (the Gupta period). It is famous for having resisted rust for well over a thousand years." },
  plinth: { title: "The base platform", text: "The tower and the mosque stand on a raised stone platform within the larger Qutb complex, a UNESCO World Heritage Site." },
};

export const PART_INFO: Record<string, PartSet> = { "taj-mahal": TAJ, "red-fort": RED, "agra-fort": AGRA, "amber-fort": AMBER, "vittala-temple-hampi": VITTALA, "national-museum-delhi": MUSEUM, "qutub-minar": QUTUB };
/** Used for a site without its own text. */
export const PART_FALLBACK: Record<string, PartSet> = { monument: TAJ, fort: RED, temple: VITTALA, museum: MUSEUM, archaeological: QUTUB };
export const partInfo = (slug: string | undefined, type: string): PartSet => (slug && PART_INFO[slug]) || PART_FALLBACK[type] || TAJ;
