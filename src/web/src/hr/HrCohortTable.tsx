// Cohort directory table for the HR Operations Cockpit: status filter pills, sortable columns,
// tabular right-aligned metrics, hover-revealed profile action, and skeleton/empty states.
import { useMemo, useState } from 'react';
import { useT, type MessageKey } from '../i18n';
import {
  formatHrDate,
  getInitials,
  getLeaderStatus,
  type CohortFilter,
  type HrCohortTableProps,
  type HrLeaderRow,
  type LeaderStatus,
  unitLabel,
} from './hrTypes';

type SortKey = 'leader' | 'progress' | 'levelsPassed' | 'pendingMeetings' | 'lastActive';
type SortDir = 'asc' | 'desc';

const FILTER_OPTIONS: { key: CohortFilter; label: MessageKey }[] = [
  { key: 'all', label: 'hr.filterAll' },
  { key: 'stuck', label: 'hr.filterStuck' },
  { key: 'active', label: 'hr.filterActive' },
  { key: 'finished', label: 'hr.filterFinished' },
];

const STATUS_META: Record<LeaderStatus, { className: string; label: MessageKey }> = {
  stuck: { className: 'is-stuck', label: 'hr.statusStuck' },
  finished: { className: 'is-finished', label: 'hr.statusFinished' },
  active: { className: 'is-active', label: 'hr.statusActive' },
};

const SKELETON_ROWS = [
  { name: 132, unit: 58, progress: 84, levels: 22, meetings: 22, date: 76 },
  { name: 156, unit: 48, progress: 78, levels: 22, meetings: 22, date: 72 },
  { name: 118, unit: 64, progress: 92, levels: 22, meetings: 22, date: 80 },
  { name: 144, unit: 52, progress: 80, levels: 22, meetings: 22, date: 74 },
  { name: 126, unit: 60, progress: 88, levels: 22, meetings: 22, date: 70 },
  { name: 150, unit: 54, progress: 82, levels: 22, meetings: 22, date: 78 },
];

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      style={{ opacity: active ? 1 : 0.4, flexShrink: 0 }}
    >
      <path
        d="M3.5 4.75L6 2.25L8.5 4.75"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={!active || dir === 'asc' ? 1 : 0.28}
      />
      <path
        d="M3.5 7.25L6 9.75L8.5 7.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={!active || dir === 'desc' ? 1 : 0.28}
      />
    </svg>
  );
}

function compareLeaders(a: HrLeaderRow, b: HrLeaderRow, key: SortKey, dir: SortDir, locale: 'en' | 'cs'): number {
  let diff = 0;
  switch (key) {
    case 'leader':
      diff = a.displayName.localeCompare(b.displayName, locale === 'cs' ? 'cs' : 'en', { sensitivity: 'base' });
      break;
    case 'progress': {
      const ratioA = a.total > 0 ? a.completed / a.total : 0;
      const ratioB = b.total > 0 ? b.completed / b.total : 0;
      diff = ratioA - ratioB || a.completed - b.completed;
      break;
    }
    case 'levelsPassed':
      diff = a.levelsPassed - b.levelsPassed;
      break;
    case 'pendingMeetings':
      diff = a.pendingMeetings - b.pendingMeetings;
      break;
    case 'lastActive': {
      const timeA = a.lastActive ? Date.parse(a.lastActive) : -1;
      const timeB = b.lastActive ? Date.parse(b.lastActive) : -1;
      diff = (Number.isNaN(timeA) ? -1 : timeA) - (Number.isNaN(timeB) ? -1 : timeB);
      break;
    }
  }
  if (diff === 0) {
    diff = a.displayName.localeCompare(b.displayName, locale === 'cs' ? 'cs' : 'en', { sensitivity: 'base' });
  }
  return dir === 'asc' ? diff : -diff;
}

export function HrCohortTable({
  leaders,
  role,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  onClearFilters,
  onSelectLeader,
  loading = false,
  selectedLeaderId = null,
}: HrCohortTableProps) {
  const { t, locale } = useT();
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const canOpenDetail = role === 'hr';
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchMatched = useMemo(() => {
    if (!normalizedQuery) return leaders;
    return leaders.filter((l) => (
      l.displayName.toLowerCase().includes(normalizedQuery)
      || (l.unit ?? '').toLowerCase().includes(normalizedQuery)
      || unitLabel(l.unit ?? '', t('hr.unit')).toLowerCase().includes(normalizedQuery)
    ));
  }, [leaders, normalizedQuery, t]);

  const counts = useMemo<Record<CohortFilter, number>>(() => {
    let stuck = 0;
    let active = 0;
    let finished = 0;
    for (const l of searchMatched) {
      const status = getLeaderStatus(l);
      if (status === 'stuck') stuck += 1;
      else if (status === 'finished') finished += 1;
      else active += 1;
    }
    return { all: searchMatched.length, stuck, active, finished };
  }, [searchMatched]);

  const filtered = useMemo(() => {
    const base = filter === 'all'
      ? searchMatched
      : searchMatched.filter((l) => getLeaderStatus(l) === filter);
    if (!sortKey) return base;
    return [...base].sort((a, b) => compareLeaders(a, b, sortKey, sortDir, locale));
  }, [searchMatched, filter, sortKey, sortDir, locale]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'leader' ? 'asc' : 'desc');
    }
  }

  function ariaSortFor(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (sortKey !== key) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  }

  const colCount = canOpenDetail ? 7 : 6;
  const hasActiveFilters = filter !== 'all' || normalizedQuery.length > 0;

  return (
    <section
      id="hr-section-cohort"
      className="hr-section hr-card hr-cohort-card"
      style={{ padding: 0 }}
      aria-labelledby="hr-cohort-title"
      aria-busy={loading || undefined}
    >
      <div className="hr-cohort-toolbar">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
          <h2 id="hr-cohort-title" className="hr-section-title">{t('hr.cohort')}</h2>
          <span className="hr-section-meta">
            {filtered.length} / {leaders.length}
          </span>
          {normalizedQuery && (
            <button
              type="button"
              className="hr-filter-pill"
              onClick={() => onSearchChange('')}
              aria-label={t('hr.searchClear')}
              title={t('hr.searchClear')}
            >
              <span>“{searchQuery.trim()}”</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>

        <div className="hr-filter-pills" role="group" aria-label={t('hr.cohort')}>
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                className={`hr-filter-pill${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onFilterChange(opt.key)}
              >
                <span>{t(opt.label)}</span>
                <span className="hr-filter-count">{counts[opt.key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="hr-table-hint" aria-hidden="true">
        {t('hr.scrollTableHint')}
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="hr-table-empty" role="status">
          <p className="hr-card-title">
            {hasActiveFilters ? t('hr.noMatches') : t('hr.noLeaders')}
          </p>
          {hasActiveFilters && (
            <>
              <p className="hr-card-desc">{t('hr.noMatchesHint')}</p>
              <button
                type="button"
                className="hr-btn-secondary"
                style={{ marginTop: '8px' }}
                onClick={onClearFilters}
              >
                {t('hr.clearFilters')}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="hr-table-scroll">
          <table className="hr-cohort-table">
            <thead>
              <tr>
                <th scope="col" aria-sort={ariaSortFor('leader')}>
                  <button type="button" className="hr-sort-btn" onClick={() => toggleSort('leader')}>
                    <span>{t('hr.leader')}</span>
                    <SortIcon active={sortKey === 'leader'} dir={sortDir} />
                  </button>
                </th>
                <th scope="col">{t('hr.unit')}</th>
                <th scope="col" className="hr-col-num" aria-sort={ariaSortFor('progress')}>
                  <button type="button" className="hr-sort-btn" onClick={() => toggleSort('progress')}>
                    <span>{t('hr.progress')}</span>
                    <SortIcon active={sortKey === 'progress'} dir={sortDir} />
                  </button>
                </th>
                <th scope="col" className="hr-col-num" aria-sort={ariaSortFor('levelsPassed')}>
                  <button type="button" className="hr-sort-btn" onClick={() => toggleSort('levelsPassed')}>
                    <span>{t('hr.levelsPassed')}</span>
                    <SortIcon active={sortKey === 'levelsPassed'} dir={sortDir} />
                  </button>
                </th>
                <th scope="col" className="hr-col-num" aria-sort={ariaSortFor('pendingMeetings')}>
                  <button type="button" className="hr-sort-btn" onClick={() => toggleSort('pendingMeetings')}>
                    <span>{t('hr.pendingMeetings')}</span>
                    <SortIcon active={sortKey === 'pendingMeetings'} dir={sortDir} />
                  </button>
                </th>
                <th scope="col" className="hr-col-num" aria-sort={ariaSortFor('lastActive')}>
                  <button type="button" className="hr-sort-btn" onClick={() => toggleSort('lastActive')}>
                    <span>{t('hr.lastActive')}</span>
                    <SortIcon active={sortKey === 'lastActive'} dir={sortDir} />
                  </button>
                </th>
                {canOpenDetail && (
                  <th scope="col" className="hr-col-num" aria-label={t('hr.viewProfile')} />
                )}
              </tr>
            </thead>
            <tbody>
              {loading
                ? SKELETON_ROWS.map((row, index) => (
                  <tr key={index} aria-hidden="true">
                    <th scope="row">
                      <div className="hr-leader-cell">
                        <span className="hr-skeleton-bar" style={{ width: '30px', height: '30px', borderRadius: '50%' }} />
                        <span className="hr-skeleton-bar" style={{ width: `${row.name}px` }} />
                      </div>
                    </th>
                    <td>
                      <span className="hr-skeleton-bar" style={{ width: `${row.unit}px` }} />
                    </td>
                    <td className="hr-col-num">
                      <span className="hr-skeleton-bar" style={{ width: `${row.progress}px` }} />
                    </td>
                    <td className="hr-col-num">
                      <span className="hr-skeleton-bar" style={{ width: `${row.levels}px` }} />
                    </td>
                    <td className="hr-col-num">
                      <span className="hr-skeleton-bar" style={{ width: `${row.meetings}px` }} />
                    </td>
                    <td className="hr-col-num">
                      <span className="hr-skeleton-bar" style={{ width: `${row.date}px` }} />
                    </td>
                    {colCount === 7 && (
                      <td className="hr-col-num">
                        <span className="hr-skeleton-bar" style={{ width: '48px' }} />
                      </td>
                    )}
                  </tr>
                ))
                : filtered.map((leader) => {
                  const status = getLeaderStatus(leader);
                  const statusMeta = STATUS_META[status];
                  const isSelected = selectedLeaderId === leader.id;
                  const ratioPct = leader.total > 0
                    ? Math.min(100, Math.round((leader.completed / leader.total) * 100))
                    : 0;

                  return (
                    <tr key={leader.id} className={isSelected ? 'is-selected' : undefined}>
                      <th scope="row">
                        <div className="hr-leader-cell">
                          <span
                            className={`hr-avatar hr-avatar-sm${status === 'stuck' ? ' hr-avatar-warn' : ''}`}
                            aria-hidden="true"
                          >
                            {getInitials(leader.displayName)}
                          </span>
                          {canOpenDetail ? (
                            <button
                              type="button"
                              className="hr-name-link"
                              title={leader.displayName}
                              onClick={() => onSelectLeader(leader.id)}
                            >
                              <span
                                style={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  maxWidth: '180px',
                                }}
                              >
                                {leader.displayName}
                              </span>
                            </button>
                          ) : (
                            <span
                              title={leader.displayName}
                              style={{
                                fontWeight: 600,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '180px',
                              }}
                            >
                              {leader.displayName}
                            </span>
                          )}
                          <span className={`hr-status-pill ${statusMeta.className}`}>
                            <span className="hr-status-dot" aria-hidden="true" />
                            <span>{t(statusMeta.label)}</span>
                          </span>
                        </div>
                      </th>
                      <td>
                        {leader.unit
                          ? <span className="hr-unit-chip">{unitLabel(leader.unit, t('hr.unit'))}</span>
                          : <span className="hr-muted-note">–</span>}
                      </td>
                      <td className="hr-col-num">
                        <div className="hr-progress-cell">
                          <span className="hr-mini-bar" aria-hidden="true">
                            <span className="hr-mini-bar-fill" style={{ width: `${ratioPct}%` }} />
                          </span>
                          <span>{leader.completed} / {leader.total}</span>
                        </div>
                      </td>
                      <td className="hr-col-num">{leader.levelsPassed}</td>
                      <td className="hr-col-num">{leader.pendingMeetings}</td>
                      <td className="hr-col-num">
                        {formatHrDate(leader.lastActive, locale, t('hr.never'))}
                      </td>
                      {canOpenDetail && (
                        <td className="hr-col-num">
                          <button
                            type="button"
                            className="hr-btn-secondary hr-btn-compact hr-row-action"
                            onClick={() => onSelectLeader(leader.id)}
                            aria-label={`${t('hr.viewProfile')}: ${leader.displayName}`}
                          >
                            {t('hr.viewProfile')}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
