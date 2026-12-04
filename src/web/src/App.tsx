import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Journey, User } from '../../shared/types';
import { clearToken, fetchJourneys, fetchMe, getToken, login, setDevUnlockAll, type SessionUser } from './api';
import { I18nProvider, LanguageSwitch, useT, type MessageKey } from './i18n';
import { AdminPage } from './admin/AdminPage';
import { MissingTopicsPanel } from './hr/MissingTopicsPanel';
import { ManagementDashboard } from './dashboard/ManagementDashboard';
import { MyCode } from './meeting/MyCode';
import { AssistantPanel } from './assistant/AssistantChat';
import { HrDashboard } from './hr/HrDashboard';
import { Illustration } from './components/Illustration';
import { LoadingBar, Skeleton, useShake } from './components/Motion';
import { JourneyList } from './journey/JourneyList';
import { roleHome } from './role';

export function App() {
  return (
    <I18nProvider>
      <SkipLink />
      <Screens />
    </I18nProvider>
  );
}

function SkipLink() {
  const { t } = useT();
  return <a className="skip" href="#main">{t('a11y.skip')}</a>;
}

function Screens() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    fetchMe()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="page"><main id="main" className="card"><LoadingBar /></main></div>;
  if (user) {
    return <Home user={user} onUserChange={setUser} onLogout={() => { clearToken(); setUser(null); }} />;
  }
  return (
    <>
      <div className="topbar"><LanguageSwitch /></div>
      <Login onLogin={setUser} />
    </>
  );
}

function Login({ onLogin }: { onLogin: (user: SessionUser) => void }) {
  const { t } = useT();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, playShake] = useShake();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      onLogin(await login(username, password));
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(status === 401 ? 'login.failed' : status === 429 ? 'login.rateLimited' : 'error.network');
      playShake();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <main id="main" className="card">
        <h1 className="page-title"><span>{t('app.name')}</span> <span className="h1-sub">{t('login.title')}</span></h1>
        <Illustration name="login-hero" className="illustration illustration-hero" />
        <form onSubmit={submit} className={`form ${shake}`} aria-busy={busy}>
          <label>
            {t('login.username')}
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required aria-invalid={error === 'login.failed'} />
          </label>
          <label>
            {t('login.password')}
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required aria-invalid={error === 'login.failed'} />
          </label>
          {error && <p className="error" role="alert">{t(error)}</p>}
          <button type="submit" className="button" disabled={busy}>{t('login.submit')}</button>
          {busy && <LoadingBar />}
        </form>
      </main>
      <footer className="footer">
        <span className="footer-duck">
          <Illustration name="duck" className="illustration illustration-duck" />
          <span>{t('login.footer')}</span>
        </span>
        <img src="/skoda-wordmark-dark.svg" alt="" className="footer-wordmark" />
      </footer>
    </div>
  );
}

function Home({ user, onUserChange, onLogout }: { user: SessionUser; onUserChange: (user: SessionUser) => void; onLogout: () => void }) {
  const { t } = useT();
  const home = roleHome(user.role);
  const [adminOpen, setAdminOpen] = useState(home === 'admin');
  const [draftTopic, setDraftTopic] = useState<string | null>(null);
  const [openJourney, setOpenJourney] = useState<string | null>(null);
  const [hrOpen, setHrOpen] = useState(false);
  const [choosingJourney, setChoosingJourney] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const isHrCockpit = draftTopic === null && (home === 'hr-dashboard' || home === 'admin' && !adminOpen && hrOpen);
  const [togglingUnlock, setTogglingUnlock] = useState(false);

  async function toggleUnlockAll() {
    if (!user.canUnlockAll || togglingUnlock) return;
    setTogglingUnlock(true);
    try {
      const { unlockAll } = await setDevUnlockAll(!user.unlockAll);
      onUserChange({ ...user, unlockAll });
    } finally {
      setTogglingUnlock(false);
    }
  }

  return (
    <div className="app-shell">
      {!isHrCockpit && (
        <header className="app-header">
          <span className="header-brand">
            <img src="/skoda-wordmark-dark.svg" alt="" className="header-wordmark" />
            <strong>{t('app.name')}</strong>
          </span>
          <div className="header-user">
            <span><span className="header-name">{user.displayName}</span> <span className="role-badge">{t(`role.${user.role}`)}</span></span>
            {user.canUnlockAll && (
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(user.unlockAll)}
                className={`button small${user.unlockAll ? '' : ' secondary'}`}
                disabled={togglingUnlock}
                onClick={toggleUnlockAll}
              >
                {t(user.unlockAll ? 'dev.unlockAllOn' : 'dev.unlockAllOff')}
              </button>
            )}
            <LanguageSwitch />
            <button type="button" className="button secondary small" aria-pressed={codeOpen} onClick={() => setCodeOpen((open) => !open)}>{t('meeting.myCode')}</button>
            <button type="button" className="button secondary small" onClick={onLogout}>{t('home.logout')}</button>
          </div>
        </header>
      )}
      {codeOpen && !isHrCockpit && (
        <div className="page"><main id="main" className="card"><MyCode onBack={() => setCodeOpen(false)} /></main></div>
      )}
      {!codeOpen && home === 'journey' && (
        openJourney
          ? <JourneyScreen journeyId={openJourney} unlockAll={Boolean(user.unlockAll)} onBack={() => { setOpenJourney(null); setChoosingJourney(true); }} />
          : <LeaderHome onOpen={setOpenJourney} autoOpen={!choosingJourney} />
      )}
      {draftTopic !== null && !codeOpen && (
        <div className="page">
          <main id="main" className="card wide path-card">
            <AdminPage initialFact={draftTopic} draftOnly={home === 'hr-dashboard'} onBack={() => setDraftTopic(null)} />
          </main>
        </div>
      )}
      {home === 'hr-dashboard' && draftTopic === null && (
        <HrScreen
          user={user}
          codeOpen={codeOpen}
          onToggleCode={() => setCodeOpen((open) => !open)}
          onCloseCode={() => setCodeOpen(false)}
          onLogout={onLogout}
        >
          <MissingTopicsPanel onCreate={setDraftTopic} />
        </HrScreen>
      )}
      {!codeOpen && home === 'management-dashboard' && <main id="main" className="mgmt-page"><ManagementDashboard /></main>}
      {home === 'admin' && draftTopic === null && (
        !codeOpen && adminOpen
          ? <div className="page"><main id="main" className="card wide path-card"><AdminPage onBack={() => setAdminOpen(false)} /></main></div>
          : hrOpen
            ? (
              <HrScreen
                user={user}
                codeOpen={codeOpen}
                onToggleCode={() => setCodeOpen((open) => !open)}
                onCloseCode={() => setCodeOpen(false)}
                onLogout={onLogout}
                onBack={() => { setCodeOpen(false); setHrOpen(false); }}
              >
                <MissingTopicsPanel onCreate={setDraftTopic} />
              </HrScreen>
            )
            : !codeOpen && <AdminHome onOpen={() => setAdminOpen(true)} onOpenHr={() => setHrOpen(true)} onCreate={setDraftTopic} />
      )}
    </div>
  );
}

function JourneyScreen({ journeyId, unlockAll, onBack }: { journeyId: string; unlockAll: boolean; onBack: () => void }) {
  return (
    <div className="page">
      <main id="main" className="card wide path-card">
        <JourneyList journeyId={journeyId} unlockAll={unlockAll} onBack={onBack} />
      </main>
      <AssistantPanel />
    </div>
  );
}

// Leaders land straight in their journey (daily sprint, #31). After 'Back' they see the list.
function LeaderHome({ onOpen, autoOpen }: { onOpen: (id: string) => void; autoOpen: boolean }) {
  const { t, l10n } = useT();
  const [journeys, setJourneys] = useState<Pick<Journey, 'id' | 'title' | 'audience'>[] | null>(null);

  useEffect(() => {
    fetchJourneys().then((list) => {
      setJourneys(list);
      const preferred = list.find((journey) => !journey.audience) ?? list[0];
      if (autoOpen && preferred) onOpen(preferred.id);
    }).catch(() => setJourneys([]));
  }, []);

  return (
    <div className="page">
      <main id="main" className="card">
        <h1 className="page-title"><span>{t('app.name')}</span> <span className="h1-sub">{t('home.journeys')}</span></h1>
        {journeys === null && <Skeleton lines={1} />}
        {journeys?.length === 0 && (
          <div className="empty-state">
            <Illustration name="empty-journeys" className="illustration illustration-empty" />
            <p>{t('home.empty')}</p>
          </div>
        )}
        <ul>
          {journeys?.map((j) => (
            <li key={j.id}>
              {l10n(j.title)}{' '}
              <button type="button" className="button small" onClick={() => onOpen(j.id)}>{t('home.open')}</button>
            </li>
          ))}
        </ul>
      </main>
      <AssistantPanel />
    </div>
  );
}

function HrScreen({
  user,
  codeOpen,
  onToggleCode,
  onCloseCode,
  onLogout,
  onBack,
  children,
}: {
  user: User;
  codeOpen: boolean;
  onToggleCode: () => void;
  onCloseCode: () => void;
  onLogout: () => void;
  onBack?: () => void;
  children?: ReactNode;
}) {
  return (
    <HrDashboard
      role={user.role}
      user={user}
      codeOpen={codeOpen}
      onToggleCode={onToggleCode}
      onCloseCode={onCloseCode}
      onLogout={onLogout}
      onBack={onBack}
    >
      {children}
    </HrDashboard>
  );
}

function AdminHome({ onOpen, onOpenHr, onCreate }: { onOpen: () => void; onOpenHr: () => void; onCreate: (topic: string) => void }) {
  const { t } = useT();
  return (
    <div className="page">
      <main id="main" className="card">
        <h1 className="page-title"><span>{t('admin.title')}</span> <span className="h1-sub">{t('app.name')}</span></h1>
        <button type="button" className="button" onClick={onOpen}>{t('home.admin')}</button>{' '}
        <button type="button" className="button" onClick={onOpenHr}>{t('home.hr')}</button>
        <MissingTopicsPanel onCreate={onCreate} />
      </main>
    </div>
  );
}

