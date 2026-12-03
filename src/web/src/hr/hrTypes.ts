// Shared types, helpers, and component prop contracts for the HR Operations Cockpit.
import type { ReactNode } from 'react';
import type { Journey, Progress, Role, User } from '../../../shared/types';
import type { HrOverview, LeaderDetail } from '../api';

export type HrSectionId = 'overview' | 'attention' | 'levels' | 'cohort' | 'content' | 'topics';

export type CohortFilter = 'all' | 'stuck' | 'finished' | 'active';

export type LeaderStatus = 'stuck' | 'finished' | 'active';

export type HrLeaderRow = HrOverview['leaders'][number];
export type HrLevelSummary = HrOverview['levels'][number];
export type HrAskedQuestion = HrOverview['askedQuestions'][number];
export type HrContentQuality = HrOverview['content'];
export type HrJourneyOption = Pick<Journey, 'id' | 'title'>;

/** Consistent locale date formatter across all HR views (including MissingTopicsPanel). */
// shortcut: seeded units are named "Unit X", so only the word is translated; real unit names would come localized from HR data.
export function unitLabel(unit: string, unitWord: string): string {
  return unit.replace(/^Unit\b/, unitWord);
}

export function formatHrDate(iso: string | null, locale: 'en' | 'cs', neverLabel: string): string {
  if (!iso) return neverLabel;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return neverLabel;
  return parsed.toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB');
}

/** Clean 2-letter uppercase initials for leader and operator avatars. */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Derives canonical status for badges, filtering, and accessibility text. */
export function getLeaderStatus(leader: Pick<HrLeaderRow, 'stuck' | 'finished'>): LeaderStatus {
  if (leader.stuck) return 'stuck';
  if (leader.finished) return 'finished';
  return 'active';
}

export interface HrCockpitShellProps {
  user?: User;
  role: Role;
  activeSection: HrSectionId;
  onSelectSection: (section: HrSectionId) => void;
  attentionCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  journeys: HrJourneyOption[];
  journeyId: string;
  onJourneyChange: (journeyId: string) => void;
  units: string[];
  unit: string;
  onUnitChange: (unit: string) => void;
  codeOpen?: boolean;
  onToggleCode?: () => void;
  onLogout?: () => void;
  onBack?: () => void;
  children: ReactNode;
}

export interface HrKpiStripProps {
  totalLeaders: number;
  finishedCount: number;
  stuckCount: number;
  openMeetingsCount: number;
  stuckDays: number;
  activeFilter: CohortFilter;
  onSelectFilter: (filter: CohortFilter) => void;
}

export interface HrTriageRailProps {
  leaders: HrLeaderRow[];
  stuckDays: number;
  remindedIds: Set<string>;
  onRemind: (leaderId: string, originEl: HTMLElement | null) => void;
  onSelectLeader?: (leaderId: string) => void;
  canOpenDetail: boolean;
}

export interface HrAnalyticsSectionProps {
  levels: HrLevelSummary[];
  askedQuestions: HrAskedQuestion[];
  content: HrContentQuality;
  activeSection?: HrSectionId;
}

export interface HrCohortTableProps {
  leaders: HrLeaderRow[];
  role: Role;
  filter: CohortFilter;
  onFilterChange: (filter: CohortFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearFilters: () => void;
  onSelectLeader: (leaderId: string) => void;
  loading?: boolean;
  selectedLeaderId?: string | null;
}

export interface HrLeaderDrawerProps {
  leader: LeaderDetail | null;
  summary?: HrLeaderRow | null;
  open: boolean;
  loading?: boolean;
  reminded?: boolean;
  onClose: () => void;
  onSaveProfile: (profile: Progress['profile']) => Promise<void>;
  onRemind?: (leaderId: string, originEl: HTMLElement | null) => void;
}
