// UI strings of the player, kept in the module (namespaced). Taken from the original game (EN and CS).
import type { Locale } from './i18n';
import type { MetricKey } from './types';

const en = {
  scenarioOf: (i: number, n: number) => `Scenario ${i} of ${n}`,
  you: 'You',
  competency: 'Competency',
  whatWouldYouDo: 'What would you do?',
  energy: 'Energy',
  energyCost: (n: number) => (n === 0 ? 'No energy' : `Energy ${n}`),
  notAffordable: 'Not enough energy',
  autopilot: 'Out of energy: you are on autopilot. Only the options that cost nothing are left.',
  earlierDecision: 'Because of an earlier decision',
  yourChoice: 'Your choice',
  immediateEffects: 'Immediately',
  noImmediate: 'No visible change.',
  whatHappens: 'What happens',
  research: 'What research says',
  sources: 'Sources',
  continue: 'Continue',
  consequenceTitle: 'Since your last decision',
  consequenceDelayed: (when: string) => `Consequence (${when})`,
  consequenceEnter: 'From an earlier decision',
  capsizedTitle: 'The boat capsized.',
  capsizedText: 'Team, Standing or Result fell to 0. Leadership failure: the scenario ends here. You can try again.',
  afloatTitle: 'Your boat stayed afloat.',
  summaryNoGrade: 'There is no single right path. Look at what each choice cost, and when.',
  yourPath: 'Your path',
  replay: 'Play again',
  finish: 'Finish mission',
  setting: 'Nordwerk Automotive and all people in these scenarios are fictional.',
  metricNames: { team: 'Team', standing: 'Standing', result: 'Result' } as Record<MetricKey, string>,
  boatLabel: (team: number, standing: number, result: number, capsized: boolean) => (capsized
    ? 'The boat has capsized.'
    : `Boat on water. Water level shows Team ${team} of 10, waves show Standing ${standing} of 10, tilt shows Result ${result} against Team.`),
};

export type Strings = typeof en;

const cs: Strings = {
  scenarioOf: (i, n) => `Scénář ${i} z ${n}`,
  you: 'Ty',
  competency: 'Kompetence',
  whatWouldYouDo: 'Co bys udělal/a?',
  energy: 'Energie',
  energyCost: (n) => (n === 0 ? 'Bez energie' : `Energie ${n}`),
  notAffordable: 'Nedostatek energie',
  autopilot: 'Došla ti energie: jedeš na autopilota. Zbývají jen možnosti, které nic nestojí.',
  earlierDecision: 'Kvůli dřívějšímu rozhodnutí',
  yourChoice: 'Tvoje rozhodnutí',
  immediateEffects: 'Okamžitě',
  noImmediate: 'Žádná viditelná změna.',
  whatHappens: 'Co se stane',
  research: 'Co říká výzkum',
  sources: 'Zdroje',
  continue: 'Pokračovat',
  consequenceTitle: 'Od tvého posledního rozhodnutí',
  consequenceDelayed: (when) => `Důsledek (${when})`,
  consequenceEnter: 'Z dřívějšího rozhodnutí',
  capsizedTitle: 'Loď se převrhla.',
  // TODO: native check (new for the journey)
  capsizedText: 'Tým, Postavení nebo Výsledek klesl na 0. Selhání vedení: scénář tady končí. Můžeš to zkusit znovu.',
  afloatTitle: 'Tvoje loď zůstala na hladině.',
  summaryNoGrade: 'Není tu jediná správná cesta. Podívej se, co tě které rozhodnutí stálo – a kdy.',
  yourPath: 'Tvoje cesta',
  replay: 'Hrát znovu',
  finish: 'Dokončit misi',
  setting: 'Nordwerk Automotive a všechny osoby v těchto scénářích jsou smyšlené.',
  // end TODO: native check
  metricNames: { team: 'Tým', standing: 'Postavení', result: 'Výsledek' },
  boatLabel: (team, standing, result, capsized) => (capsized
    ? 'Loď se převrhla.'
    : `Loď na vodě. Hladina vody ukazuje Tým ${team} z 10, vlny ukazují Postavení ${standing} z 10, náklon ukazuje Výsledek ${result} vůči Týmu.`),
};

export const strings = (locale: Locale): Strings => (locale === 'cs' ? cs : en);
