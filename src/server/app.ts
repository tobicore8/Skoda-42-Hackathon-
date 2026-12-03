// Express API. Routes follow docs/KICKOFF.md section 4 (API surface). This is the scaffold stub:
// login, current user and read-only journeys. Other routes come with their issues.
import express, { type NextFunction, type Request, type Response } from 'express';
import type { Role } from '../shared/types';
import { signToken, verifyPassword, verifyToken, type TokenPayload } from './auth';
import { listJourneys, readJourney, readUsers, toPublicUser } from './storage';

export interface AppOptions { journeysDir: string; usersFile: string; secret: string }

export type AuthedRequest = Request & { auth?: TokenPayload };

/** Middleware: rejects requests without a valid token. Pass roles to also restrict by role. */
export const requireAuth = (secret: string, ...roles: Role[]) =>
  (req: AuthedRequest, res: Response, next: NextFunction) => {
    const token = req.get('authorization')?.replace(/^Bearer /, '') ?? '';
    const payload = verifyToken(token, secret);
    if (!payload) return void res.status(401).json({ error: 'not_authenticated' });
    if (roles.length && !roles.includes(payload.role)) return void res.status(403).json({ error: 'forbidden' });
    req.auth = payload;
    next();
  };

export function createApp({ journeysDir, usersFile, secret }: AppOptions) {
  const app = express();
  app.use(express.json());

  const auth = (...roles: Role[]) => requireAuth(secret, ...roles);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/login', (req, res) => {
    const { username, password } = req.body ?? {};
    const user = readUsers(usersFile).find((u) => u.username === username);
    if (!user || typeof password !== 'string' || !verifyPassword(password, user.passwordHash)) {
      return void res.status(401).json({ error: 'invalid_credentials' });
    }
    res.json({ token: signToken(user, secret), user: toPublicUser(user) });
  });

  app.get('/api/me', auth(), (req: AuthedRequest, res) => {
    const user = readUsers(usersFile).find((u) => u.id === req.auth!.sub);
    if (!user) return void res.status(401).json({ error: 'not_authenticated' });
    res.json(toPublicUser(user));
  });

  app.get('/api/journeys', (_req, res) => {
    res.json(listJourneys(journeysDir).map(({ id, title, audience }) => ({ id, title, audience })));
  });

  app.get('/api/journeys/:id', (req, res) => {
    const journey = readJourney(journeysDir, req.params.id);
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    res.json(journey);
  });

  return app;
}
