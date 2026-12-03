import { useEffect, useState, type FormEvent } from 'react';
import type { Journey, User } from '../../shared/types';
import { clearToken, fetchJourneys, fetchMe, getToken, login } from './api';
import { I18nProvider, LanguageSwitch, useT, type MessageKey } from './i18n';
import { AdminPage } from './admin/AdminPage';
import { AssistantPanel } from './assistant/AssistantChat';
import { HrDashboard } from './hr/HrDashboard';
import { JourneyList } from './journey/JourneyList';

export function App() {
  return (
    <I18nProvider>
      <SkipLink />
      <div className="topbar"><LanguageSwitch /></div>
      <Screens />
    </I18nProvider>
  );
}

function SkipLink() {
  const { t } = useT();
  return <a className="skip" href="#main">{t('a11y.skip')}</a>;
}

function Screens() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    fetchMe()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  if (checking) return null;
  return user ? <Home user={user} onLogout={() => { clearToken(); setUser(null); }} /> : <Login onLogin={setUser} />;
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const { t } = useT();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      onLogin(await login(username, password));
    } catch (err) {
      setError((err as { status?: number }).status === 401 ? 'login.failed' : 'error.network');
    }
  }

  return (
    <div className="page">
      <main id="main" className="card">
        <h1 className="brand">{t('app.name')}</h1>
        <h2>{t('login.title')}</h2>
        <form onSubmit={submit} className="form">
          <label>
            {t('login.username')}
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            {t('login.password')}
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && <p className="error" role="alert">{t(error)}</p>}
          <button type="submit" className="button">{t('login.submit')}</button>
        </form>
      </main>
      <footer className="footer">{t('login.footer')}</footer>
    </div>
  );
}

function Home({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { t, l10n } = useT();
  const [journeys, setJourneys] = useState<Pick<Journey, 'id' | 'title'>[] | null>(null);
  const [openJourney, setOpenJourney] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(user.role === 'hr'); // HR lands on the dashboard; #32/#69 replaces this with role routing

  useEffect(() => {
    fetchJourneys().then(setJourneys).catch(() => setJourneys([]));
  }, []);

  if (adminOpen) {
    return (
      <div className="page">
        <main id="main" className="card wide path-card">
          <AdminPage onBack={() => setAdminOpen(false)} />
        </main>
      </div>
    );
  }

  if (hrOpen) {
    return (
      <div className="page">
        <main id="main" className="card wide path-card">
          <HrDashboard role={user.role} onBack={() => setHrOpen(false)} />
        </main>
      </div>
    );
  }

  if (openJourney) {
    return (
      <div className="page">
        <main id="main" className="card wide path-card">
          <JourneyList journeyId={openJourney} onBack={() => setOpenJourney(null)} />
        </main>
        <AssistantPanel />
      </div>
    );
  }

  return (
    <div className="page">
      <main id="main" className="card">
        <h1 className="brand">{t('app.name')}</h1>
        <p>
          {t('home.signedInAs')} <strong>{user.displayName}</strong> ({t(`role.${user.role}`)})
        </p>
        <h2>{t('home.journeys')}</h2>
        {journeys?.length === 0 && <p>{t('home.empty')}</p>}
        <ul>
          {journeys?.map((j) => (
            <li key={j.id}>
              {l10n(j.title)}{' '}
              <button type="button" className="button small" onClick={() => setOpenJourney(j.id)}>{t('home.open')}</button>
            </li>
          ))}
        </ul>
        {(user.role === 'hr' || user.role === 'admin') && (
          <button type="button" className="button" onClick={() => setHrOpen(true)}>{t('home.hr')}</button>
        )}{' '}
        {user.role === 'admin' && (
          <button type="button" className="button" onClick={() => setAdminOpen(true)}>{t('home.admin')}</button>
        )}{' '}
        <button type="button" className="button secondary" onClick={onLogout}>{t('home.logout')}</button>
      </main>
      <AssistantPanel />
    </div>
  );
}
