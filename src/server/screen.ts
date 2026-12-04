// What the leader sees on screen, as plain text for the assistant. Built on the server from our own
// mission content, so the browser sends only ids. Never includes what would give away an answer:
// quiz options and explanations, discovery hints and accepted answers, mini-game solutions.
import type { Mission } from '../shared/types';

export const MAX_SCREEN_CHARS = 3000;

export function missionScreenText(mission: Mission, locale: 'en' | 'cs'): string {
  const t = (text: { en: string; cs: string }) => text[locale];
  const lines = [`Mission (${mission.type}): ${t(mission.title)}`, t(mission.summary)];
  switch (mission.type) {
    case 'article':
      lines.push(t(mission.config.body));
      break;
    case 'video':
    case 'podcast':
      if (mission.config.transcript) lines.push(`Transcript: ${t(mission.config.transcript)}`);
      break;
    case 'quiz':
      lines.push(...mission.config.questions.map((q, i) => `Question ${i + 1}: ${t(q.q)}`));
      break;
    case 'reflect':
      lines.push(`Task: ${t(mission.config.prompt)}`);
      break;
    case 'action':
      lines.push(`Task: ${t(mission.config.instruction)}`);
      break;
    case 'discovery':
      lines.push(`Task: ${t(mission.config.question)}`);
      break;
    case 'assistant':
      lines.push(`Task: ${t(mission.config.task)}`);
      break;
    case 'minigame':
      lines.push(`Task: ${t(mission.config.prompt)}`);
      break;
    case 'meeting':
      lines.push(`Task: ${t(mission.config.instruction)}`, ...mission.config.talkingPoints.map((p) => `Talking point: ${t(p)}`));
      break;
    case 'scenario':
      break;
  }
  const text = lines.filter(Boolean).join('\n');
  return text.length <= MAX_SCREEN_CHARS ? text : `${text.slice(0, MAX_SCREEN_CHARS).replace(/\s+\S*$/, '')} …`;
}
