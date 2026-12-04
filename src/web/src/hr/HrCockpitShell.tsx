// App shell for the HR Operations Cockpit: collapsible sidebar with gliding indicator,
// 64px sticky top utility bar, editorial hero with ambient dot field, and fluid main frame.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useT, type MessageKey } from '../i18n';
import { AmbientDotField } from './AmbientDotField';
import { getInitials, unitLabel, type HrCockpitShellProps, type HrSectionId } from './hrTypes';

interface NavItemConfig {
  id: HrSectionId;
  labelKey: MessageKey;
  icon: ReactNode;
}

interface NavGroupConfig {
  id: string;
  labelKey: MessageKey;
  items: NavItemConfig[];
}

const ICON_PROPS = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'operations',
    labelKey: 'hr.nav.operations',
    items: [
      {
        id: 'overview',
        labelKey: 'hr.nav.overview',
        icon: (
          <svg {...ICON_PROPS}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        ),
      },
      {
        id: 'attention',
        labelKey: 'hr.nav.attention',
        icon: (
          <svg {...ICON_PROPS}>
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'people',
    labelKey: 'hr.nav.people',
    items: [
      {
        id: 'cohort',
        labelKey: 'hr.nav.cohort',
        icon: (
          <svg {...ICON_PROPS}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'program',
    labelKey: 'hr.nav.program',
    items: [
      {
        id: 'levels',
        labelKey: 'hr.nav.levels',
        icon: (
          <svg {...ICON_PROPS}>
            <path d="M12 2 2 7l10 5 10-5-10-5Z" />
            <path d="m2 17 10 5 10-5" />
            <path d="m2 12 10 5 10-5" />
          </svg>
        ),
      },
      {
        id: 'content',
        labelKey: 'hr.nav.content',
        icon: (
          <svg {...ICON_PROPS}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
            <path d="M14 2v6h6" />
            <path d="m9 15 2 2 4-4" />
          </svg>
        ),
      },
      {
        id: 'topics',
        labelKey: 'hr.nav.topics',
        icon: (
          <svg {...ICON_PROPS}>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <path d="M12 17h.01" />
          </svg>
        ),
      },
    ],
  },
];

function useMediaMatches(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, [query]);

  return matches;
}

export function HrCockpitShell({
  user,
  role,
  activeSection,
  onSelectSection,
  attentionCount,
  searchQuery,
  onSearchChange,
  journeys,
  journeyId,
  onJourneyChange,
  units,
  unit,
  onUnitChange,
  codeOpen,
  onToggleCode,
  onLogout,
  onBack,
  children,
}: HrCockpitShellProps) {
  const { t, l10n, locale, setLocale } = useT();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDrawerSidebar = useMediaMatches('(max-width: 1024px)');
  const isTabletOrMobile = useMediaMatches('(max-width: 768px)');
  const isNarrowMobile = useMediaMatches('(max-width: 640px)');

  const heroRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const navInnerRef = useRef<HTMLDivElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const navBtnRefs = useRef<Partial<Record<HrSectionId, HTMLButtonElement | null>>>({});

  const [indicator, setIndicator] = useState<{ y: number; h: number; ready: boolean }>({
    y: 0,
    h: 36,
    ready: false,
  });

  // Never keep desktop collapsed classes active while the mobile drawer is open.
  const isDesktopCollapsed = collapsed && !mobileOpen;

  const measureIndicator = useCallback(() => {
    const container = navInnerRef.current;
    const activeBtn = navBtnRefs.current[activeSection];
    if (!container || !activeBtn) return;

    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();

    if (btnRect.height > 0) {
      const y = Math.round(btnRect.top - containerRect.top);
      const h = Math.round(btnRect.height);
      setIndicator((prev) => (prev.ready && prev.y === y && prev.h === h ? prev : { y, h, ready: true }));
      return;
    }

    // Fallback when layout geometry is unavailable (e.g. non-visual test environments).
    if (activeBtn.offsetHeight > 0) {
      let y = activeBtn.offsetTop;
      let parent = activeBtn.offsetParent as HTMLElement | null;
      while (parent && parent !== container) {
        y += parent.offsetTop;
        parent = parent.offsetParent as HTMLElement | null;
      }
      const h = activeBtn.offsetHeight;
      setIndicator((prev) => (prev.ready && prev.y === y && prev.h === h ? prev : { y, h, ready: true }));
    }
  }, [activeSection]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, isDesktopCollapsed, mobileOpen, locale, attentionCount]);

  useEffect(() => {
    const container = navInnerRef.current;
    if (!container) return;

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measureIndicator);
      ro.observe(container);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', measureIndicator);
    return () => window.removeEventListener('resize', measureIndicator);
  }, [measureIndicator]);

  // Close mobile drawer on Escape and return focus to the menu toggle.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const roleKey = `role.${role}` as const;
  const roleLabel = t(roleKey);
  const displayName = user?.displayName || roleLabel;
  const initials = getInitials(displayName);

  const rootClassName = [
    'hr-cockpit',
    isDesktopCollapsed ? 'is-collapsed' : '',
    mobileOpen ? 'is-mobile-nav-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const indicatorStyle = {
    '--indicator-y': `${indicator.y}px`,
    '--indicator-h': `${indicator.h}px`,
    opacity: indicator.ready ? 1 : 0,
  } as CSSProperties;

  const handleNavClick = (sectionId: HrSectionId) => {
    onSelectSection(sectionId);
    setMobileOpen(false);
  };

  const handleSidebarToggle = () => {
    if (mobileOpen) {
      setMobileOpen(false);
      menuBtnRef.current?.focus();
      return;
    }
    setCollapsed((prev) => !prev);
  };

  const renderSearchBox = (fullWidth?: boolean) => (
    <div
      className="hr-search-box"
      style={fullWidth ? { maxWidth: 'none', width: '100%', flex: '1 1 100%' } : undefined}
    >
      <svg
        className="hr-search-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <input
        type="search"
        className="hr-search-input"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={t('hr.searchPlaceholder')}
        aria-label={t('hr.searchPlaceholder')}
      />
      {searchQuery.length > 0 && (
        <button
          type="button"
          className="hr-search-clear"
          onClick={() => onSearchChange('')}
          aria-label={t('hr.searchClear')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      )}
    </div>
  );

  const renderJourneySelect = (compact: boolean, idSuffix: string) => {
    if (journeys.length === 0) return null;
    const selectId = `hr-journey-${idSuffix}`;
    return (
      <div className="hr-select-wrap">
        {!compact && (
          <label className="hr-select-label" htmlFor={selectId}>
            {t('hr.journey')}
          </label>
        )}
        <select
          id={selectId}
          className="hr-select"
          aria-label={t('hr.journey')}
          value={journeyId}
          onChange={(e) => onJourneyChange(e.target.value)}
          style={compact ? { maxWidth: 'min(320px, 100%)' } : undefined}
          title={l10n(journeys.find((j) => j.id === journeyId)?.title ?? { en: '', cs: '' })}
        >
          {journeys.map((j) => (
            <option key={j.id} value={j.id}>
              {l10n(j.title)}
            </option>
          ))}
        </select>
      </div>
    );
  };

  const renderUnitSelect = (compact: boolean, idSuffix: string) => {
    const selectId = `hr-unit-${idSuffix}`;
    return (
      <div className="hr-select-wrap">
        {!compact && (
          <label className="hr-select-label" htmlFor={selectId}>
            {t('hr.unit')}
          </label>
        )}
        <select
          id={selectId}
          className="hr-select"
          aria-label={t('hr.unit')}
          value={unit}
          onChange={(e) => onUnitChange(e.target.value)}
          style={compact ? { maxWidth: 150 } : undefined}
        >
          <option value="">{t('hr.allUnits')}</option>
          {units.map((u) => (
            <option key={u} value={u}>
              {unitLabel(u, t('hr.unit'))}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <div className={rootClassName}>
      {/* Mobile drawer backdrop */}
      <div
        className="hr-sidebar-backdrop"
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      {/* Collapsible Navigation Sidebar */}
      <aside
        id="hr-sidebar"
        className="hr-sidebar"
        aria-label={t('hr.heroEyebrow')}
        aria-hidden={isDrawerSidebar && !mobileOpen ? true : undefined}
        inert={isDrawerSidebar && !mobileOpen ? true : undefined}
      >
        <div className="hr-sidebar-head">
          <div className="hr-sidebar-brand">
            <img
              src="/skoda-wordmark-electric.svg"
              alt="Škoda"
              className="hr-wordmark"
              style={{ height: 18 }}
            />
            <span className="hr-brand-sub">{t('app.name')}</span>
          </div>
          <button
            type="button"
            className="hr-icon-btn"
            onClick={handleSidebarToggle}
            aria-label={
              mobileOpen
                ? t('hr.nav.collapse')
                : collapsed
                  ? t('hr.nav.expand')
                  : t('hr.nav.collapse')
            }
            aria-expanded={mobileOpen ? true : !collapsed}
            title={
              mobileOpen
                ? t('hr.nav.collapse')
                : collapsed
                  ? t('hr.nav.expand')
                  : t('hr.nav.collapse')
            }
          >
            {mobileOpen ? (
              <svg {...ICON_PROPS}>
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : collapsed ? (
              <svg {...ICON_PROPS}>
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
                <path d="m14 9 3 3-3 3" />
              </svg>
            ) : (
              <svg {...ICON_PROPS}>
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
                <path d="m16 15-3-3 3-3" />
              </svg>
            )}
          </button>
        </div>

        <nav className="hr-nav" aria-label={t('hr.heroEyebrow')}>
          <div
            ref={navInnerRef}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--hr-sp-5)',
              flex: '1 0 auto',
            }}
          >
            <span
              className="hr-nav-indicator"
              aria-hidden="true"
              style={indicatorStyle}
            />

            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="hr-nav-group">
                <div className="hr-nav-group-label">{t(group.labelKey)}</div>
                <ul className="hr-nav-list">
                  {group.items.map((item) => {
                    const isActive = activeSection === item.id;
                    const label = t(item.labelKey);
                    const showBadge = item.id === 'attention' && attentionCount > 0;
                    const itemClass = [
                      'hr-nav-item',
                      isActive ? 'is-active' : '',
                      isActive && !indicator.ready ? 'is-solid' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <li key={item.id}>
                        <button
                          ref={(el) => {
                            navBtnRefs.current[item.id] = el;
                          }}
                          type="button"
                          className={itemClass}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={
                            isDesktopCollapsed
                              ? showBadge
                                ? `${label} (${attentionCount})`
                                : label
                              : undefined
                          }
                          title={isDesktopCollapsed ? label : undefined}
                          onClick={() => handleNavClick(item.id)}
                        >
                          <span className="hr-nav-icon">{item.icon}</span>
                          <span className="hr-nav-label">{label}</span>
                          {showBadge && (
                            <span className="hr-nav-badge">{attentionCount}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div
          className="hr-sidebar-footer"
          style={{
            flexDirection: 'column',
            alignItems: isDesktopCollapsed ? 'center' : 'stretch',
            gap: 'var(--hr-sp-2)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isDesktopCollapsed ? 'center' : 'flex-start',
              gap: 'var(--hr-sp-3)',
              minWidth: 0,
            }}
          >
            <span
              className="hr-avatar hr-avatar-sm"
              aria-hidden="true"
              title={isDesktopCollapsed ? `${displayName} · ${roleLabel}` : undefined}
            >
              {initials}
            </span>
            <div className="hr-sidebar-user-meta" style={{ flex: 1 }}>
              <span className="hr-sidebar-user-name">{displayName}</span>
              <span
                className="hr-unit-chip hr-sidebar-user-role"
                style={{ width: 'fit-content', marginTop: 2 }}
              >
                {roleLabel}
              </span>
            </div>
          </div>

          {(onBack || onLogout) && (
            <div
              style={{
                display: 'flex',
                flexDirection: isDesktopCollapsed ? 'column' : 'row',
                flexWrap: isDesktopCollapsed ? 'nowrap' : 'wrap',
                alignItems: 'center',
                gap: 'var(--hr-sp-2)',
              }}
            >
              {onBack &&
                (isDesktopCollapsed ? (
                  <button
                    type="button"
                    className="hr-icon-btn"
                    onClick={onBack}
                    aria-label={t('hr.back')}
                    title={t('hr.back')}
                  >
                    <svg {...ICON_PROPS}>
                      <path d="m12 19-7-7 7-7" />
                      <path d="M19 12H5" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hr-btn-secondary hr-btn-compact"
                    onClick={onBack}
                    style={{ flex: '1 1 auto' }}
                  >
                    <svg {...ICON_PROPS}>
                      <path d="m12 19-7-7 7-7" />
                      <path d="M19 12H5" />
                    </svg>
                    <span>{t('hr.back')}</span>
                  </button>
                ))}

              {onLogout &&
                (isDesktopCollapsed ? (
                  <button
                    type="button"
                    className="hr-icon-btn"
                    onClick={onLogout}
                    aria-label={t('home.logout')}
                    title={t('home.logout')}
                  >
                    <svg {...ICON_PROPS}>
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hr-btn-ghost hr-btn-compact"
                    onClick={onLogout}
                    style={{ flex: '1 1 auto' }}
                  >
                    <svg {...ICON_PROPS}>
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>{t('home.logout')}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      </aside>

      {/* Main Column: Sticky 64px Top Utility Bar + Editorial Hero + Cockpit Content */}
      <div className="hr-main-col">
        <header className="hr-topbar">
          <div className="hr-topbar-left">
            <button
              ref={menuBtnRef}
              type="button"
              className="hr-icon-btn hr-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={t('hr.nav.menu')}
              aria-expanded={mobileOpen}
              aria-controls="hr-sidebar"
            >
              <svg {...ICON_PROPS}>
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {isNarrowMobile && (
              <img
                src="/skoda-wordmark-dark.svg"
                alt="Škoda"
                className="hr-wordmark"
                style={{ height: 15 }}
              />
            )}

            {renderSearchBox(false)}
          </div>

          <div className="hr-topbar-right">
            {renderJourneySelect(true, 'topbar')}
            {renderUnitSelect(true, 'topbar')}

            <div className="hr-lang-switch" role="group" aria-label={t('lang.label')}>
              {(['en', 'cs'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  className="hr-lang-btn"
                  aria-pressed={locale === code}
                  lang={code}
                  onClick={() => setLocale(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {onToggleCode && (
              <button
                type="button"
                className="hr-btn-secondary hr-btn-compact"
                aria-pressed={Boolean(codeOpen)}
                aria-label={t('meeting.myCode')}
                title={t('meeting.myCode')}
                onClick={onToggleCode}
              >
                <svg {...ICON_PROPS}>
                  <rect x="3" y="3" width="6" height="6" rx="1" />
                  <rect x="15" y="3" width="6" height="6" rx="1" />
                  <rect x="3" y="15" width="6" height="6" rx="1" />
                  <path d="M15 15h2v2h-2z" />
                  <path d="M19 15h2v2h-2z" />
                  <path d="M15 19h2v2h-2z" />
                  <path d="M19 19h2v2h-2z" />
                </svg>
                <span className="hr-topbar-hide-sm">{t('meeting.myCode')}</span>
              </button>
            )}
          </div>
        </header>

        <main id="main" ref={mainRef} className="hr-content-wrap" aria-labelledby="hr-title">
          <AmbientDotField containerRef={mainRef} page />
          <div
            ref={heroRef}
            className="hr-hero"
            style={{
              position: 'relative',
              overflow: 'hidden',
              paddingBlock: 'var(--hr-sp-2)',
            }}
          >

            <div className="hr-hero-copy" style={{ position: 'relative', zIndex: 1 }}>
              <p className="hr-hero-eyebrow">{t('hr.heroEyebrow')}</p>
              <h1 id="hr-title" className="hr-hero-title">
                {t('hr.title')}
              </h1>
              <p className="hr-hero-subtitle">{t('hr.heroSubtitle')}</p>
            </div>

            {(isTabletOrMobile || onBack) && (
              <div className="hr-hero-controls" style={{ position: 'relative', zIndex: 1 }}>
                {isNarrowMobile && renderSearchBox(true)}
                {isTabletOrMobile && renderJourneySelect(false, 'hero')}
                {isTabletOrMobile && renderUnitSelect(false, 'hero')}
                {onBack && (
                  <button
                    type="button"
                    className="hr-btn-secondary hr-btn-compact"
                    onClick={onBack}
                  >
                    <svg {...ICON_PROPS}>
                      <path d="m12 19-7-7 7-7" />
                      <path d="M19 12H5" />
                    </svg>
                    <span>{t('hr.back')}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
