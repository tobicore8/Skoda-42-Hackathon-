// Synthetic EN/CS content for "Spot the Hazard" workplace walk (legal-safety topic).
import type { L10n } from '../../../../shared/types';
import type { Hazard } from './rules';

export const HAZARDS: readonly Hazard[] = [
  {
    id: 'exit',
    zone: 'shop',
    x: 17,
    y: 44,
    title: {
      en: 'Blocked emergency exit',
      cs: 'Zablokovaný nouzový východ',
    },
    clue: {
      en: 'Two stacked crates sit directly in front of the emergency exit door near the assembly lane.',
      cs: 'Dvě naskládané bedny stojí přímo před dveřmi nouzového východu u montážní linky.',
    },
    choices: [
      {
        label: {
          en: 'Stop, move the crates with the team now and remind everyone at the next huddle.',
          cs: 'Zastavit, hned s týmem bedny odklidit a připomenout pravidlo na další poradě.',
        },
        outcome: {
          en: 'The exit is clear within two minutes and the whole shift sees that escape routes are non-negotiable.',
          cs: 'Východ je do dvou minut volný a celá směna vidí, že o únikových cestách se nediskutuje.',
        },
        takeaway: {
          en: 'Clear hazards immediately and visibly — what a leader walks past becomes the new standard.',
          cs: 'Rizika řešte okamžitě a viditelně — co vedoucí přejde bez povšimnutí, stane se novým standardem.',
        },
        points: 2,
      },
      {
        label: {
          en: 'Push one crate aside yourself after the shift so production is not slowed down.',
          cs: 'Po směně jednu bednu sám odsunout, aby se nezdržela výroba.',
        },
        outcome: {
          en: 'The exit stays blocked for hours and the team assumes temporary storage there is fine.',
          cs: 'Východ zůstává hodiny zablokovaný a tým má dojem, že tam bedny dočasně nevadí.',
        },
        takeaway: {
          en: 'Never trade an escape route for a few minutes of output. Safety comes before schedule.',
          cs: 'Nikdy neměňte volnou únikovou cestu za pár minut výkonu. Bezpečnost má vždy přednost před plánem.',
        },
        points: 0,
      },
    ],
  },
  {
    id: 'ppe',
    zone: 'shop',
    x: 24,
    y: 72,
    title: {
      en: 'Missing protective gear in work bay',
      cs: 'Chybějící ochranné pomůcky v pracovní zóně',
    },
    clue: {
      en: 'A colleague steps inside the marked assembly bay without a high-visibility vest or safety glasses.',
      cs: 'Kolega vstoupil do vyznačené montážní zóny bez reflexní vesty a ochranných brýlí.',
    },
    choices: [
      {
        label: {
          en: 'Let it go this once — they said they only need to check a part for two minutes.',
          cs: 'Tentokrát to nechat být — říkali, že se jen na dvě minuty podívají na díl.',
        },
        outcome: {
          en: 'Other team members notice the exception and start skipping glasses for short tasks too.',
          cs: 'Ostatní v týmu si výjimky všimnou a brzy začnou brýle při krátkých úkonech vynechávat také.',
        },
        takeaway: {
          en: 'A "two-minute exception" is enough for a serious eye injury and erodes trust in safety rules.',
          cs: '„Dvouminutová výjimka“ stačí k vážnému úrazu oka a podkopává respekt k bezpečnostním pravidlům.',
        },
        points: 0,
      },
      {
        label: {
          en: 'Step in calmly, hand them spare gear and explain that the rule applies to everyone.',
          cs: 'Klidně zakročit, podat náhradní pomůcky a připomenout, že pravidlo platí pro všechny.',
        },
        outcome: {
          en: 'They put the vest and glasses on without tension, and the team sees consistent, fair leadership.',
          cs: 'Vezmou si vestu i brýle bez napětí a tým vidí důsledné a férové vedení.',
        },
        takeaway: {
          en: 'Respectful, consistent intervention protects people without shaming them.',
          cs: 'Respektující a důsledný zásah chrání lidi, aniž by je zbytečně shazoval.',
        },
        points: 2,
      },
    ],
  },
  {
    id: 'spill',
    zone: 'shop',
    x: 48,
    y: 79,
    title: {
      en: 'Spill and loose cable on walkway',
      cs: 'Rozlitá kapalina a volný kabel v uličce',
    },
    clue: {
      en: 'A slick puddle and an extension cord cross the marked pedestrian path between the bay and office.',
      cs: 'Přes vyznačenou cestu pro pěší mezi zónou a kanceláří je louže kapaliny a natažený prodlužovací kabel.',
    },
    choices: [
      {
        label: {
          en: 'Mark the spot immediately, get it cleaned and rerouted, and log a quick near-miss.',
          cs: 'Místo hned označit, zajistit úklid i přeložení kabelu a zapsat krátkou skoronehodu.',
        },
        outcome: {
          en: 'No one slips, the cable gets a proper overhead routing, and maintenance fixes the root leak.',
          cs: 'Nikdo neuklouzne, kabel se bezpečně přeloží a údržba odstraní příčinu úniku.',
        },
        takeaway: {
          en: 'Logging near-misses prevents real accidents and helps fix root causes instead of mopping twice.',
          cs: 'Hlášení skoronehod brání skutečným úrazům a pomáhá odstranit příčinu místo opakovaného úklidu.',
        },
        points: 2,
      },
      {
        label: {
          en: 'Step carefully around it and add a note for tomorrow morning maintenance.',
          cs: 'Opatrně to obejít a napsat poznámku pro ranní údržbu na zítřek.',
        },
        outcome: {
          en: 'Ten minutes later a teammate carrying parts trips on the cord and strains an ankle.',
          cs: 'O deset minut později kolega s díly zakopne o kabel a podvrtne si kotník.',
        },
        takeaway: {
          en: 'Walkways carry busy people carrying loads — secure slip and trip hazards on the spot.',
          cs: 'Chodbami chodí lidé s nákladem — rizika uklouznutí a zakopnutí zajistěte ihned na místě.',
        },
        points: 0,
      },
    ],
  },
  {
    id: 'laptop',
    zone: 'office',
    x: 76,
    y: 59,
    title: {
      en: 'Unlocked screen with HR data',
      cs: 'Odemčený notebook s citlivými HR daty',
    },
    clue: {
      en: 'An unattended laptop in the shared office shows a teammate\'s appraisal notes and pay band.',
      cs: 'Na sdíleném stole v kanceláři zůstal bez dozoru odemčený notebook s hodnocením a mzdovými údaji.',
    },
    choices: [
      {
        label: {
          en: 'Minimize the window and say nothing so your colleague does not feel embarrassed.',
          cs: 'Minimalizovat okno a nic neříkat, aby to kolegovi nebylo trapné.',
        },
        outcome: {
          en: 'The laptop stays unlocked — anyone can reopen the file, and the habit never changes.',
          cs: 'Notebook zůstává odemčený — kdokoliv může soubor znovu otevřít a návyk se nezmění.',
        },
        takeaway: {
          en: 'Minimizing a window does not lock personal data. Always lock the screen and coach privately.',
          cs: 'Minimalizace okna osobní údaje nechrání. Vždy obrazovku zamkněte a soukromě to s kolegou proberte.',
        },
        points: 1,
      },
      {
        label: {
          en: 'Lock the screen immediately and give your colleague a quick private reminder.',
          cs: 'Obrazovku ihned zamknout a kolegovi to krátce a soukromě připomenout.',
        },
        outcome: {
          en: 'Personal data is protected right away and your colleague appreciates the discreet heads-up.',
          cs: 'Osobní údaje jsou hned v bezpečí a kolega ocení diskrétní upozornění.',
        },
        takeaway: {
          en: 'Protecting personal HR data is both a legal duty and the foundation of team trust.',
          cs: 'Ochrana osobních a HR údajů je zákonná povinnost i základ důvěry v týmu.',
        },
        points: 2,
      },
    ],
  },
  {
    id: 'overtime',
    zone: 'office',
    x: 85,
    y: 33,
    title: {
      en: 'Unapproved 13-hour shift on board',
      cs: 'Neschválená 13hodinová směna na tabuli',
    },
    clue: {
      en: 'The shift plan shows a dedicated teammate staying for 13 straight hours without a legal rest break.',
      cs: 'Rozpis směn ukazuje, že obětavý kolega zůstává 13 hodin v kuse bez zákonné přestávky na odpočinek.',
    },
    choices: [
      {
        label: {
          en: 'Speak with them now, enforce the legal rest period and rebalance the remaining work.',
          cs: 'Hned si s ním promluvit, zajistit zákonný odpočinek a rozdělit zbývající práci.',
        },
        outcome: {
          en: 'Fatigue risk drops, labour law limits are respected and the team learns that hero hours are not expected.',
          cs: 'Klesá riziko únavy, dodrží se zákoník práce a tým ví, že se nečeká „hrdinské“ přetěžování.',
        },
        takeaway: {
          en: 'Leaders are accountable for working-time rules — tired people make dangerous mistakes.',
          cs: 'Vedoucí odpovídá za dodržování pracovní doby — unavení lidé dělají nebezpečné chyby.',
        },
        points: 2,
      },
      {
        label: {
          en: 'Thank them for the effort and quietly sign off the extra hours tomorrow.',
          cs: 'Poděkovat jim za nasazení a přesčas zítra potichu schválit zpětně.',
        },
        outcome: {
          en: 'You breach labour-law rest rules and signal that burning out is the way to impress you.',
          cs: 'Porušíte zákonná pravidla odpočinku a dáte signál, že vyčerpání je cesta k uznání.',
        },
        takeaway: {
          en: 'Never reward breaches of rest and overtime limits — fix the workload instead.',
          cs: 'Nikdy neodměňujte porušování limitů přesčasů a odpočinku — místo toho upravte rozdělení práce.',
        },
        points: 0,
      },
    ],
  },
];

export const TAKEAWAYS: readonly L10n[] = [
  {
    en: 'The standard you walk past is the standard you accept — address visible hazards right away.',
    cs: 'Standard, kolem kterého projdete bez reakce, je standard, který schvalujete — viditelná rizika řešte hned.',
  },
  {
    en: 'Safety and compliance cover both physical hazards (exits, PPE, walkways) and legal duties (data privacy, rest breaks).',
    cs: 'Bezpečnost a compliance zahrnují jak fyzická rizika (východy, OOPP, uličky), tak zákonné povinnosti (ochrana dat, přestávky).',
  },
  {
    en: 'Intervene calmly, fix the cause with the team and log near-misses so the same risk does not return.',
    cs: 'Zasahujte klidně, odstraňujte příčinu spolu s týmem a hlašte skoronehody, aby se riziko nevrátilo.',
  },
];
