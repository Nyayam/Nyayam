// Situation input rules and fixed copy (E6-1).
// Limits: API_SPECIFICATION §2 and SECURITY_SPECIFICATION §7 (3–1,000 characters after trimming, NFC).
// The warning is the exact text from SECURITY_SPECIFICATION §6.
export const SITUATION_MIN = 3;
export const SITUATION_MAX = 1000;
export const PII_WARNING = "Don't enter names, phone numbers, account numbers or addresses.";

/** A situation name for display: a no-break space keeps " /" with the word before it when the line wraps. */
export const displayName = (name) => name.replaceAll(' / ', ' / ');

/** The text the server will check: NFC-normalised and trimmed. */
export const normaliseSituation = (text) => text.normalize('NFC').trim();

/** Length in characters (code points) of the normalised text, the way the server counts it. */
export const situationLength = (text) => [...normaliseSituation(text)].length;
