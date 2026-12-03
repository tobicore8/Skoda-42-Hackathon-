import type { MessageKey } from '../i18n';

// Badge ids come from the server. An id without a translation is shown as it is.
const BADGE_KEYS: Partial<Record<MessageKey, true>> = {
  'badge.first-mission': true, 'badge.first-level': true, 'badge.all-types': true,
  'badge.streak-3': true, 'badge.scenario-survived': true, 'badge.real-meeting': true,
};

export const badgeLabel = (id: string, t: (key: MessageKey) => string): string =>
  (`badge.${id}` in BADGE_KEYS ? t(`badge.${id}` as MessageKey) : id);
