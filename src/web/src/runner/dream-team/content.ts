// Content of "Build Your Dream Team". Team-written and synthetic: invented people, no real Škoda data.
import type { L10n } from '../../../../shared/types';
import type { Candidate, Project } from './rules';

export const PROJECT: Project = {
  title: { en: 'Roll out a new quality check in six weeks', cs: 'Zavést novou kontrolu kvality za šest týdnů' },
  brief: {
    en: 'Your manager gives you a project: a new quality check, measured, planned, trained on every shift and as simple as possible. Pick four people and give each of them one task.',
    cs: 'Nadřízený vám svěří projekt: novou kontrolu kvality, změřenou, naplánovanou, proškolenou na všech směnách a co nejjednodušší. Vyberte čtyři lidi a každému dejte jeden úkol.',
  },
  needs: { tech: 4, plan: 3, people: 3, ideas: 2 },
  tasks: [
    { id: 'measure', skill: 'tech', title: { en: 'Set up the measuring and the data', cs: 'Nastavit měření a data' } },
    { id: 'plan', skill: 'plan', title: { en: 'Draw up the six-week plan', cs: 'Sestavit šestitýdenní plán' } },
    { id: 'train', skill: 'people', title: { en: 'Train colleagues on every shift', cs: 'Proškolit kolegy na všech směnách' } },
    { id: 'simplify', skill: 'ideas', title: { en: 'Find ways to make the check simpler', cs: 'Najít způsoby, jak kontrolu zjednodušit' } },
  ],
};

export const CANDIDATES: Candidate[] = [
  {
    id: 'petra', name: 'Petra', role: { en: 'Process engineer', cs: 'Procesní inženýrka' },
    level: 'senior', personality: 'analyst', skills: { tech: 3, plan: 1, people: 0, ideas: 2 }, growth: 'people',
  },
  {
    id: 'martin', name: 'Martin', role: { en: 'Production planner', cs: 'Plánovač výroby' },
    level: 'mid', personality: 'driver', skills: { tech: 1, plan: 3, people: 1, ideas: 0 }, growth: 'ideas',
  },
  {
    id: 'hana', name: 'Hana', role: { en: 'Senior specialist', cs: 'Seniorní specialistka' },
    level: 'senior', personality: 'driver', skills: { tech: 2, plan: 2, people: 1, ideas: 0 }, growth: 'ideas',
  },
  {
    id: 'lucie', name: 'Lucie', role: { en: 'Trainer', cs: 'Školitelka' },
    level: 'mid', personality: 'connector', skills: { tech: 0, plan: 1, people: 3, ideas: 1 }, growth: 'plan',
  },
  {
    id: 'jakub', name: 'Jakub', role: { en: 'Junior technician', cs: 'Mladší technik' },
    level: 'junior', personality: 'creator', skills: { tech: 2, plan: 0, people: 1, ideas: 1 }, growth: 'tech',
  },
  {
    id: 'ondrej', name: 'Ondřej', role: { en: 'IT specialist', cs: 'IT specialista' },
    level: 'senior', personality: 'analyst', skills: { tech: 3, plan: 1, people: 0, ideas: 1 }, growth: 'people',
  },
  {
    id: 'klara', name: 'Klára', role: { en: 'Operator', cs: 'Operátorka' },
    level: 'junior', personality: 'connector', skills: { tech: 1, plan: 0, people: 2, ideas: 1 }, growth: 'plan',
  },
];

export const TAKEAWAYS: L10n[] = [
  { en: 'A strong team covers the skills the work needs, not just the skills you like.', cs: 'Silný tým pokrývá dovednosti, které práce potřebuje, ne jen ty, které máte rádi.' },
  { en: 'Mix experience and personalities: seniors guide, juniors grow, different views catch mistakes.', cs: 'Kombinujte zkušenosti a povahy: senioři vedou, junioři rostou a různé pohledy odhalí chyby.' },
  { en: 'Delegate to develop people: a stretch task with a mentor beats giving everything to your best expert.', cs: 'Delegujte tak, aby lidé rostli: náročnější úkol s mentorem je lepší než dát vše nejlepšímu expertovi.' },
];
