import type { AssistantQuestion } from '../../../server/assistant';
import type { AssistantScreen } from './screen';

const MAX = 500; // limit of POST /api/assistant

export function askBody(text: string, locale: AssistantQuestion['locale'], context?: string, screen?: AssistantScreen | null): AssistantQuestion {
  const question = text.slice(0, MAX);
  const extra = context?.slice(0, MAX);
  // A tapped quiz question is both question and context; send it once.
  const body: AssistantQuestion = extra && extra !== question ? { question, locale, context: extra } : { question, locale };
  return screen ? { ...body, screen } : body;
}
