// HR Operations Cockpit (#35): KPIs, Needs Attention triage rail with micro-celebration reminders,
// level progress, most asked quiz questions, content quality, cohort directory, and leader detail drawer.
// Data comes from GET /api/hr/overview and GET /api/hr/leaders/:id.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Journey, Progress, Role, User } from '../../../shared/types';
import {
  fetchHrOverview,
  fetchJourneys,
  fetchLeaderDetail,
  saveLeaderProfile,
  sendReminder,
  type HrOverview,
  type LeaderDetail,
} from '../api';
import { Illustration } from '../components/Illustration';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { useT } from '../i18n';
import { MyCode } from '../meeting/MyCode';
import { HrAnalyticsSection } from './HrAnalyticsSection';
import { HrCockpitShell } from './HrCockpitShell';
import { HrCohortTable } from './HrCohortTable';
import { HrKpiStrip } from './HrKpiStrip';
import { HrLeaderDrawer } from './HrLeaderDrawer';
import { HrTriageRail } from './HrTriageRail';
import { triggerParticleBurst, usePrefersReducedMotion } from './hrMotion';
import type { CohortFilter, HrSectionId } from './hrTypes';

export interface HrDashboardProps {
  role: Role;
  user?: User;
  onBack?: () => void;
  codeOpen?: boolean;
  onToggleCode?: () => void;
  onCloseCode?: () => void;
  onLogout?: () => void;
  children?: ReactNode;
}

const SECTION_DOM_ID: Record<HrSectionId, string> = {
  overview: 'hr-section-overview',
  attention: 'hr-section-attention',
  levels: 'hr-section-levels',
  cohort: 'hr-section-cohort',
  content: 'hr-section-content',
  topics: 'hr-section-topics',
};

export function HrDashboard({
  role,
  user,
  onBack,
  codeOpen,
  onToggleCode,
  onCloseCode,
  onLogout,
  children,
}: HrDashboardProps) {
  const { t } = useT();
  const reducedMotion = usePrefersReducedMotion();

  const [journeys, setJourneys] = useState<Pick<Journey, 'id' | 'title'>[]>([]);
  const [journeyId, setJourneyId] = useState('');
  const [unit, setUnit] = useState('');
  const [data, setData] = useState<HrOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [reminded, setReminded] = useState<Set<string>>(new Set());

  const [activeSection, setActiveSection] = useState<HrSectionId>('overview');
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [detail, setDetail] = useState<LeaderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const detailReqRef = useRef(0);
  const overviewReqRef = useRef(0);

  useEffect(() => {
    fetchJourneys().then(setJourneys).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    const reqId = ++overviewReqRef.current; // a slower earlier response must not overwrite a newer filter
    setFailed(false);
    setLoading(true);
    fetchHrOverview(journeyId, unit)
      .then((d) => {
        if (overviewReqRef.current === reqId) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (overviewReqRef.current === reqId) {
          setFailed(true);
          setLoading(false);
        }
      });
  }, [journeyId, unit]);

  // Silent background refresh for the live pitch (#156): keeps filters and open leader drawer untouched.
  const refreshLive = useCallback(() => {
    const reqId = ++overviewReqRef.current;
    fetchHrOverview(journeyId, unit)
      .then((d) => {
        if (overviewReqRef.current === reqId) {
          setData(d);
          setFailed(false);
        }
        if (role === 'hr' && selectedLeaderId) {
          const detailReq = ++detailReqRef.current;
          fetchLeaderDetail(d.journeyId, selectedLeaderId)
            .then((result) => {
              if (detailReqRef.current === detailReq) setDetail(result);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [journeyId, unit, role, selectedLeaderId]);

  useLiveRefresh(refreshLive, { intervalMs: 10_000 });

  const handleSelectSection = useCallback(
    (section: HrSectionId) => {
      setActiveSection(section);
      if (section === 'overview') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      const el = document.getElementById(SECTION_DOM_ID[section]);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reducedMotion],
  );

  const handleRemind = useCallback(
    (leaderId: string, originEl: HTMLElement | null) => {
      setActionFailed(false);
      sendReminder(leaderId)
        .then(() => {
          setReminded((prev) => new Set(prev).add(leaderId));
          triggerParticleBurst(originEl, reducedMotion);
        })
        .catch(() => setActionFailed(true));
    },
    [reducedMotion],
  );

  const handleSelectLeader = useCallback(
    (leaderId: string) => {
      if (role !== 'hr' || !data) return;
      const reqId = ++detailReqRef.current;
      setActionFailed(false);
      setSelectedLeaderId(leaderId);
      setDetail(null);
      setDetailLoading(true);
      fetchLeaderDetail(data.journeyId, leaderId)
        .then((result) => {
          if (detailReqRef.current === reqId) {
            setDetail(result);
            setDetailLoading(false);
          }
        })
        .catch(() => {
          if (detailReqRef.current === reqId) {
            setDetailLoading(false);
            setSelectedLeaderId(null);
            setActionFailed(true);
          }
        });
    },
    [role, data],
  );

  const handleCloseDrawer = useCallback(() => {
    detailReqRef.current += 1;
    setSelectedLeaderId(null);
    setDetail(null);
    setDetailLoading(false);
  }, []);

  const handleSaveProfile = useCallback(
    async (profile: Progress['profile']) => {
      if (!detail) return;
      await saveLeaderProfile(detail.id, profile);
      setDetail((prev) => (prev?.id === detail.id ? { ...prev, profile } : prev));
    },
    [detail],
  );

  const handleClearFilters = useCallback(() => {
    setCohortFilter('all');
    setSearchQuery('');
  }, []);

  const stuck = useMemo(() => data?.leaders.filter((l) => l.stuck) ?? [], [data]);
  const finished = useMemo(() => data?.leaders.filter((l) => l.finished).length ?? 0, [data]);
  const openMeetings = useMemo(
    () => data?.leaders.reduce((sum, l) => sum + l.pendingMeetings, 0) ?? 0,
    [data],
  );
  const selectedSummary = useMemo(
    () => (selectedLeaderId ? data?.leaders.find((l) => l.id === selectedLeaderId) ?? null : null),
    [data, selectedLeaderId],
  );

  const closeCode = useCallback(() => {
    if (onCloseCode) onCloseCode();
    else if (codeOpen && onToggleCode) onToggleCode();
  }, [codeOpen, onCloseCode, onToggleCode]);

  useEffect(() => {
    if (!codeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [codeOpen, closeCode]);

  return (
    <>
      <HrCockpitShell
        user={user}
        role={role}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        attentionCount={stuck.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        journeys={journeys}
        journeyId={journeyId || data?.journeyId || ''}
        onJourneyChange={setJourneyId}
        units={data?.units ?? []}
        unit={unit}
        onUnitChange={setUnit}
        codeOpen={codeOpen}
        onToggleCode={onToggleCode}
        onLogout={onLogout}
        onBack={onBack}
      >
        {failed && (
          <div className="hr-alert-banner" role="alert">
            {t('hr.loadFailed')}
          </div>
        )}
        {actionFailed && (
          <div className="hr-alert-banner" role="alert">
            {t('hr.actionFailed')}
          </div>
        )}

        {!data && loading && !failed && (
          <div className="hr-section" aria-live="polite">
            <div className="hr-kpi-grid" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="hr-kpi-card">
                  <span className="hr-skeleton-bar" style={{ width: '48%', height: '12px' }} />
                  <span className="hr-skeleton-bar" style={{ width: '36%', height: '28px' }} />
                  <span className="hr-skeleton-bar" style={{ width: '64%', height: '12px' }} />
                </div>
              ))}
            </div>
            <HrCohortTable
              leaders={[]}
              role={role}
              filter={cohortFilter}
              onFilterChange={setCohortFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onClearFilters={handleClearFilters}
              onSelectLeader={handleSelectLeader}
              loading
              selectedLeaderId={selectedLeaderId}
            />
          </div>
        )}

        {data && data.leaders.length === 0 && (
          <section className="hr-section hr-card" id="hr-section-overview">
            <div className="empty-state">
              <Illustration name="empty-answer" className="illustration illustration-empty" />
              <p className="hr-muted-note">{t('hr.noLeaders')}</p>
            </div>
          </section>
        )}

        {data && data.leaders.length > 0 && (
          <>
            <section id="hr-section-overview" className="hr-section" style={{ scrollMarginTop: '84px' }}>
              <HrKpiStrip
                totalLeaders={data.leaders.length}
                finishedCount={finished}
                stuckCount={stuck.length}
                openMeetingsCount={openMeetings}
                stuckDays={data.stuckDays}
                activeFilter={cohortFilter}
                onSelectFilter={setCohortFilter}
              />
            </section>

            <div className="hr-section">
              <HrTriageRail
                leaders={stuck}
                stuckDays={data.stuckDays}
                remindedIds={reminded}
                onRemind={handleRemind}
                onSelectLeader={role === 'hr' ? handleSelectLeader : undefined}
                canOpenDetail={role === 'hr'}
              />
            </div>

            <HrAnalyticsSection
              levels={data.levels}
              askedQuestions={data.askedQuestions}
              content={data.content}
              activeSection={activeSection}
            />

            <HrCohortTable
              leaders={data.leaders}
              role={role}
              filter={cohortFilter}
              onFilterChange={setCohortFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onClearFilters={handleClearFilters}
              onSelectLeader={handleSelectLeader}
              loading={loading}
              selectedLeaderId={selectedLeaderId}
            />
          </>
        )}

        {children && <div className="hr-section">{children}</div>}
      </HrCockpitShell>

      <HrLeaderDrawer
        leader={detail}
        summary={selectedSummary}
        open={Boolean(selectedLeaderId)}
        loading={detailLoading}
        reminded={selectedLeaderId ? reminded.has(selectedLeaderId) : false}
        onClose={handleCloseDrawer}
        onSaveProfile={handleSaveProfile}
        onRemind={handleRemind}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`hr-drawer-portal hr-qr-portal${codeOpen ? ' is-open' : ''}`}
            aria-hidden={!codeOpen}
          >
            <div className="hr-drawer-backdrop" onClick={closeCode} />
            <aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="hr-qr-drawer-title"
              className="hr-drawer hr-qr-drawer"
            >
              <header className="hr-drawer-header">
                <div className="hr-drawer-identity">
                  <div className="hr-drawer-title-group">
                    <span className="hr-hero-eyebrow">{t('hr.heroEyebrow')}</span>
                    <h2 id="hr-qr-drawer-title" className="hr-drawer-title">
                      {t('meeting.myCode')}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  className="hr-drawer-close"
                  onClick={closeCode}
                  aria-label={t('hr.closeDrawer')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </header>
              <div className="hr-drawer-body hr-qr-body">
                {codeOpen && <MyCode onBack={closeCode} />}
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
