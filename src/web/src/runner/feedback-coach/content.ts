import type { L10n } from '../../../../shared/types';
import type { FeedbackRating } from './rules';

interface FeedbackChoice extends FeedbackRating {
  phrase: L10n;
  reply: L10n;
}

interface FeedbackStep {
  title: L10n;
  prompt: L10n;
  choices: readonly FeedbackChoice[];
}

const copy = (en: string, cs: string): L10n => ({ en, cs });

export const STEPS: readonly FeedbackStep[] = [
  {
    title: copy('Observation', 'Pozorování'),
    prompt: copy('Open the conversation with what you observed.', 'Začněte rozhovor tím, čeho jste si všimli.'),
    choices: [
      {
        phrase: copy('You never take shift handovers seriously.', 'Předávání směn nikdy neberete vážně.'),
        reply: copy('That sounds like a judgment. Which handovers do you mean?', 'To zní jako výtka. Která předání máte na mysli?'),
        clarity: 0, trust: 0,
      },
      {
        phrase: copy(
          'On Tuesday and Thursday, the handover notes arrived 15 minutes after the next shift started.',
          'V úterý a ve čtvrtek dorazily poznámky k předání směny 15 minut po začátku následující směny.',
        ),
        reply: copy('I remember both shifts. I had trouble closing out the checks on time.', 'Obě směny si pamatuji. Nestihl jsem včas dokončit kontroly.'),
        clarity: 2, trust: 2,
      },
      {
        phrase: copy('Could we talk about how handovers have been going lately?', 'Můžeme si promluvit o tom, jak v poslední době probíhá předávání směn?'),
        reply: copy('Of course. Is there a particular handover you want to discuss?', 'Jistě. Chcete probrat nějaké konkrétní předání?'),
        clarity: 1, trust: 2,
      },
    ],
  },
  {
    title: copy('Impact', 'Dopad'),
    prompt: copy('Explain what the delay meant for the incoming team.', 'Vysvětlete, co zpoždění znamenalo pro nastupující tým.'),
    choices: [
      {
        phrase: copy('The incoming team had to repeat the checks because they could not see what was already done.', 'Nastupující tým musel kontroly zopakovat, protože neviděl, které už byly hotové.'),
        reply: copy('I can see the extra work that caused. I had not realized they repeated the checks.', 'Chápu, že jim to přidělalo práci. Nevěděl jsem, že kontroly opakovali.'),
        clarity: 2, trust: 2,
      },
      {
        phrase: copy('It made the start of the shift harder for everyone.', 'Všem to zkomplikovalo začátek směny.'),
        reply: copy('What got harder for them?', 'Co konkrétně jim to zkomplikovalo?'),
        clarity: 1, trust: 1,
      },
      {
        phrase: copy('The incoming team had to repeat the checks. You let them down.', 'Nastupující tým musel kontroly zopakovat. Zklamal jste je.'),
        reply: copy('I understand the checks were repeated. I would like to explain what happened on my shift.', 'Rozumím, že kontroly museli zopakovat. Rád bych vysvětlil, co se na mé směně stalo.'),
        clarity: 2, trust: 0,
      },
    ],
  },
  {
    title: copy('Next step', 'Další krok'),
    prompt: copy('Agree on a specific change for the next handover.', 'Domluvte se na konkrétní změně pro příští předání směny.'),
    choices: [
      {
        phrase: copy('Please try harder with the next handover.', 'Při příštím předání se prosím víc snažte.'),
        reply: copy('I want to improve. What should I do differently?', 'Chci to zlepšit. Co mám udělat jinak?'),
        clarity: 0, trust: 1,
      },
      {
        phrase: copy('I expect the notes five minutes before the next shift starts.', 'Očekávám poznámky pět minut před začátkem další směny.'),
        reply: copy('I know the deadline now. What should I do if the checks are still running?', 'Teď vím, do kdy to má být. Co mám dělat, když kontroly ještě poběží?'),
        clarity: 2, trust: 1,
      },
      {
        phrase: copy(
          'Could we share the notes five minutes before the next shift and flag any open checks? What would help you do that?',
          'Můžeme poznámky sdílet pět minut před začátkem další směny a označit nedokončené kontroly? Co by vám v tom pomohlo?',
        ),
        reply: copy('That works. A reminder before the end of the shift would help me flag what is still open.', 'To by šlo. Připomínka před koncem směny by mi pomohla označit, co ještě není hotové.'),
        clarity: 2, trust: 2,
      },
    ],
  },
];
