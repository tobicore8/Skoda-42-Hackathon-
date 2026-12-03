// Languages of the scenario texts. The app is EN and CS; the original game also had German.
export const LOCALES = ["en", "cs"] as const;
export type Locale = (typeof LOCALES)[number];
