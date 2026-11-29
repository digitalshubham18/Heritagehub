export const TICKET_KEY = "hh_ticket_";
/** Ids of tickets saved on this device (own confirmed tickets only). */
export function savedTicketIds(): string[] { try { return Object.keys(localStorage).filter((k) => k.startsWith(TICKET_KEY)).map((k) => k.slice(TICKET_KEY.length)); } catch { return []; } }
/** Removes every saved ticket (called on sign-out so a shared device keeps nothing). */
export function clearSavedTickets() { try { Object.keys(localStorage).filter((k) => k.startsWith(TICKET_KEY)).forEach((k) => localStorage.removeItem(k)); } catch { /* storage unavailable */ } }
