// Content of "The Leadership Dilemma". Team-written and synthetic: invented people, no real Škoda data.
// One week, three days. Each day three issues arrive at once and the leader picks what to do first.
import type { L10n } from '../../../../shared/types';
import type { Day } from './rules';

export const DAYS: Day[] = [
  {
    id: 'monday',
    when: { en: 'Monday, 9:00', cs: 'Pondělí, 9:00' },
    prompt: {
      en: 'Three things land on your desk at once. You have time for one right now.',
      cs: 'Na stůl vám dopadnou tři věci najednou. Teď máte čas jen na jednu.',
    },
    issues: [
      {
        spot: 'desk', icon: '⏰',
        bubble: { en: 'Missed deadline', cs: 'Zmeškaný termín' },
        detail: { en: "Adam missed Friday's deadline for the test report.", cs: 'Adam nestihl páteční termín testovacího protokolu.' },
      },
      {
        spot: 'phone', icon: '☎️',
        bubble: { en: 'Customer complaint', cs: 'Stížnost zákazníka' },
        detail: { en: 'A customer calls: the report is late and they are angry.', cs: 'Volá zákazník: protokol má zpoždění a je rozzlobený.' },
      },
      {
        spot: 'office', icon: '📁',
        bubble: { en: 'Project Orion', cs: 'Projekt Orion' },
        detail: { en: 'Eva needs your input on project Orion today.', cs: 'Eva dnes potřebuje váš vstup k projektu Orion.' },
      },
    ],
    choices: [
      {
        spot: 'desk', points: 2,
        action: {
          en: 'Talk to Adam for 10 minutes: find out why it slipped and agree a realistic new date.',
          cs: 'Promluvte si 10 minut s Adamem: zjistěte, proč se termín posunul, a dohodněte reálný nový termín.',
        },
        effects: { team: 10, customer: 5, delivery: -5 },
        outcome: {
          en: 'Adam was stuck waiting for test data. At 10:00 you call the customer back with a real date. They are not happy, but they trust you. Eva gets your input after lunch.',
          cs: 'Adam čekal na testovací data. V 10:00 voláte zákazníkovi s reálným termínem. Nadšený není, ale věří vám. Eva dostane váš vstup po obědě.',
        },
        lesson: {
          en: 'Facts first. Ten minutes with your team member gives you the facts you need for every other conversation.',
          cs: 'Nejdřív fakta. Deset minut s členem týmu vám dá fakta pro všechny další rozhovory.',
        },
      },
      {
        spot: 'phone', points: 1,
        action: {
          en: 'Call the customer right away and promise the report by tomorrow.',
          cs: 'Hned zavolejte zákazníkovi a slibte protokol do zítřka.',
        },
        effects: { team: -10, customer: 10, delivery: -5 },
        outcome: {
          en: 'The customer calms down. Then you learn Adam is still missing test data, so tomorrow is not realistic. Adam feels pushed into your promise.',
          cs: 'Zákazník se uklidní. Pak zjistíte, že Adamovi pořád chybí testovací data, takže zítřek není reálný. Adam má pocit, že ho tlačíte do vašeho slibu.',
        },
        lesson: {
          en: 'An angry customer feels urgent, but a promise without facts can create the next missed deadline.',
          cs: 'Rozzlobený zákazník působí naléhavě, ale slib bez faktů může způsobit další zmeškaný termín.',
        },
      },
      {
        spot: 'office', points: 0,
        action: {
          en: 'Start with project Orion. Eva asked nicely and it feels easier.',
          cs: 'Začněte projektem Orion. Eva prosila hezky a je to příjemnější.',
        },
        effects: { team: -10, customer: -15, delivery: 10 },
        outcome: {
          en: 'Eva is pleased. Meanwhile the customer calls again and complains to your manager, and Adam is still alone with his problem.',
          cs: 'Eva je spokojená. Mezitím zákazník volá znovu a stěžuje si u vašeho nadřízeného a Adam zůstává se svým problémem sám.',
        },
        lesson: {
          en: 'Avoiding the uncomfortable issue does not make it go away. It grows while you wait.',
          cs: 'Vyhýbáním se nepříjemnému problému ho nevyřešíte. Zatímco čekáte, roste.',
        },
      },
    ],
  },
  {
    id: 'wednesday',
    when: { en: 'Wednesday, 8:30', cs: 'Středa, 8:30' },
    prompt: {
      en: 'The test data has arrived, but the week is tight.',
      cs: 'Testovací data dorazila, ale týden je napjatý.',
    },
    issues: [
      {
        spot: 'desk', icon: '😵',
        bubble: { en: 'Overloaded', cs: 'Přetížení' },
        detail: { en: 'Adam has three urgent tasks and says he cannot do them all.', cs: 'Adam má tři naléhavé úkoly a říká, že je všechny nestihne.' },
      },
      {
        spot: 'phone', icon: '📅',
        bubble: { en: 'Meeting request', cs: 'Žádost o schůzku' },
        detail: { en: 'The customer wants a two-hour meeting today to go through every detail.', cs: 'Zákazník chce dnes dvouhodinovou schůzku a projít každý detail.' },
      },
      {
        spot: 'office', icon: '🤝',
        bubble: { en: 'Borrow Adam?', cs: 'Půjčit Adama?' },
        detail: { en: 'Eva asks to borrow Adam for project Orion for two days.', cs: 'Eva si chce na dva dny půjčit Adama na projekt Orion.' },
      },
    ],
    choices: [
      {
        spot: 'office', points: 0,
        action: {
          en: 'Lend Adam to Eva to keep good relations with a colleague.',
          cs: 'Půjčte Adama Evě, ať máte s kolegyní dobré vztahy.',
        },
        effects: { team: -15, customer: -5, delivery: -5 },
        outcome: {
          en: 'Eva is grateful. But Adam now has four tasks, stays late twice, and the report is late again.',
          cs: 'Eva je vděčná. Adam má ale teď čtyři úkoly, dvakrát zůstane přesčas a protokol má znovu zpoždění.',
        },
        lesson: {
          en: 'Every yes to someone else is a no to something you already promised. Check capacity before you agree.',
          cs: 'Každé ano někomu jinému je ne něčemu, co jste už slíbili. Než souhlasíte, ověřte kapacitu.',
        },
      },
      {
        spot: 'phone', points: 1,
        action: {
          en: 'Spend the afternoon in the long customer meeting.',
          cs: 'Strávte odpoledne na dlouhé schůzce se zákazníkem.',
        },
        effects: { team: -5, customer: 10, delivery: -10 },
        outcome: {
          en: 'The customer feels heard. But nobody helped Adam decide, so he jumped between tasks and the report slipped by another day.',
          cs: 'Zákazník má pocit, že ho slyšíte. Adamovi ale nikdo nepomohl rozhodnout, skákal mezi úkoly a protokol se posunul o další den.',
        },
        lesson: {
          en: 'Time with a customer is valuable, but your team also needs you to make decisions.',
          cs: 'Čas se zákazníkem je cenný, ale i váš tým potřebuje, abyste rozhodovali.',
        },
      },
      {
        spot: 'desk', points: 2,
        action: {
          en: "Rank Adam's tasks with him by impact and move one to a colleague. Tell Eva: not this week.",
          cs: 'Seřaďte s Adamem jeho úkoly podle dopadu a jeden předejte kolegovi. Evě řekněte: tento týden ne.',
        },
        effects: { team: 10, customer: 0, delivery: 10 },
        outcome: {
          en: 'Adam knows what matters most and finishes the report. You offer the customer a 15-minute update instead of a long meeting, and they accept. Eva is disappointed but understands.',
          cs: 'Adam ví, co je nejdůležitější, a protokol dokončí. Zákazníkovi místo dlouhé schůzky nabídnete 15minutový přehled a on souhlasí. Eva je zklamaná, ale chápe to.',
        },
        lesson: {
          en: "Protecting your team's focus is part of your job. A clear 'not now' is better than yes to everything.",
          cs: 'Chránit soustředění týmu patří k vaší práci. Jasné „teď ne“ je lepší než ano na všechno.',
        },
      },
    ],
  },
  {
    id: 'friday',
    when: { en: 'Friday, 14:00', cs: 'Pátek, 14:00' },
    prompt: {
      en: 'The report is delivered. The week ends with three requests.',
      cs: 'Protokol je odevzdaný. Týden končí třemi požadavky.',
    },
    issues: [
      {
        spot: 'desk', icon: '⭐',
        bubble: { en: 'Hard week', cs: 'Těžký týden' },
        detail: { en: 'Adam delivered the report after a hard week.', cs: 'Adam po těžkém týdnu protokol odevzdal.' },
      },
      {
        spot: 'phone', icon: '✉️',
        bubble: { en: 'Feedback', cs: 'Zpětná vazba' },
        detail: { en: 'The customer writes: thanks, but please warn us earlier next time.', cs: 'Zákazník píše: díky, ale příště nás prosím varujte dřív.' },
      },
      {
        spot: 'office', icon: '📊',
        bubble: { en: 'Status report', cs: 'Report stavu' },
        detail: { en: 'Your manager wants a written status of all projects by Monday.', cs: 'Váš nadřízený chce do pondělí písemný stav všech projektů.' },
      },
    ],
    choices: [
      {
        spot: 'phone', points: 1,
        action: {
          en: 'Reply to the customer with a long apology that lists everything that went wrong.',
          cs: 'Odpovězte zákazníkovi dlouhou omluvou se seznamem všeho, co se pokazilo.',
        },
        effects: { team: -5, customer: 5, delivery: 0 },
        outcome: {
          en: 'The customer likes the honesty. Adam hears about the email from a colleague and wonders why nobody talked to him first.',
          cs: 'Zákazník ocení upřímnost. Adam se o e-mailu dozví od kolegy a diví se, proč s ním nikdo nemluvil jako první.',
        },
        lesson: {
          en: 'Talk to your team before you talk about your team.',
          cs: 'Mluvte se svým týmem dřív, než budete mluvit o svém týmu.',
        },
      },
      {
        spot: 'desk', points: 2,
        action: {
          en: 'Thank Adam for something specific and agree together how to flag risks earlier.',
          cs: 'Poděkujte Adamovi za něco konkrétního a společně se dohodněte, jak dřív hlásit rizika.',
        },
        effects: { team: 15, customer: 5, delivery: 5 },
        outcome: {
          en: 'Adam feels seen. You agree on a simple rule: any risk to a deadline is raised on day one. You send that rule to the customer, and they like it. The status report takes an hour on Monday.',
          cs: 'Adam cítí uznání. Dohodnete jednoduché pravidlo: každé riziko pro termín se hlásí hned první den. Pravidlo pošlete zákazníkovi a ten ho ocení. Report stavu vám v pondělí zabere hodinu.',
        },
        lesson: {
          en: 'Recognition plus a lesson learned turns a bad week into a better way of working, and it also answers the customer.',
          cs: 'Uznání a poučení promění špatný týden v lepší způsob práce a zároveň odpoví zákazníkovi.',
        },
      },
      {
        spot: 'office', points: 0,
        action: {
          en: 'Spend Friday afternoon polishing the status report for your manager.',
          cs: 'Strávte páteční odpoledne vylepšováním reportu pro nadřízeného.',
        },
        effects: { team: -10, customer: -5, delivery: 5 },
        outcome: {
          en: 'The report looks great. Adam goes into the weekend without a word of thanks, and the customer waits until Tuesday for an answer.',
          cs: 'Report vypadá skvěle. Adam odchází na víkend bez jediného poděkování a zákazník čeká na odpověď do úterý.',
        },
        lesson: {
          en: 'Reporting upwards matters, but people and customers come before polishing.',
          cs: 'Reportování nahoru je důležité, ale lidé a zákazníci mají přednost před vylepšováním.',
        },
      },
    ],
  },
];

export const TAKEAWAYS: L10n[] = [
  { en: 'Prioritise by impact and cause, not by who is loudest.', cs: 'Určujte priority podle dopadu a příčiny, ne podle toho, kdo je nejhlasitější.' },
  { en: 'Get the facts before you promise anything.', cs: 'Než něco slíbíte, zjistěte fakta.' },
  { en: 'Every choice has a cost: what you leave waits, and it can grow.', cs: 'Každá volba něco stojí: co odložíte, čeká a může narůst.' },
];
