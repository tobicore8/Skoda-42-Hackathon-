// Answer check for discovery missions. Kept apart from React so it can be unit tested.

/** Share of the XP that is kept when the hint was used. Passed as the score, so the XP scales with it. */
export const HINT_SCORE = 0.6;

/** Lower case, no accents, single spaces. "Škoda  Space" and "skoda space" compare equal. */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** True when the answer contains one of the accepted keywords. */
export function isAccepted(answer: string, accepted: string[]): boolean {
  const given = normalize(answer);
  return given.length > 0 && accepted.some((a) => given.includes(normalize(a)));
}
