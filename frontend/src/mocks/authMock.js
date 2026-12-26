import { delay, loadDb, resetDb, saveDb } from './db';

export const DEMO_ACCOUNTS = [
  {
    role: 'learner',
    label: 'Learner',
    name: 'Asha Patil',
    identifier: '9000000001',
    password: 'demo',
  },
  {
    role: 'parent',
    label: 'Parent',
    name: 'Rajesh Patil',
    identifier: '9000000002',
    password: 'demo',
  },
  {
    role: 'instructor',
    label: 'Instructor',
    name: 'Meera Joshi',
    identifier: '9000000003',
    password: 'demo',
  },
  {
    role: 'office',
    label: 'Office',
    name: 'Kavita Kulkarni',
    identifier: '9000000004',
    password: 'demo',
  },
  {
    role: 'owner',
    label: 'Owner',
    name: 'Vikramaditya Gokhale',
    identifier: '9000000005',
    password: 'demo',
  },
];

function sanitizeUser(user) {
  if (!user) {
    return null;
  }
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export async function mockLogin({ identifier, password }) {
  await delay(180);
  const db = loadDb();
  const normalized = String(identifier ?? '')
    .trim()
    .toLowerCase();
  const match = db.users.find(
    (u) => u.mobile === normalized || u.email.toLowerCase() === normalized,
  );

  if (!match || match.password !== password) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Invalid mobile/email or password. Please check and try again.',
      },
    };
  }

  db.currentUserId = match.id;
  saveDb(db);
  return {
    ok: true,
    data: {
      token: `mock-token-${match.id}`,
      user: sanitizeUser(match),
    },
  };
}

export async function mockMe() {
  await delay(80);
  const db = loadDb();
  if (!db.currentUserId) {
    return {
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Not signed in.' },
    };
  }
  const user = db.users.find((u) => u.id === db.currentUserId);
  if (!user) {
    return {
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Session expired.' },
    };
  }
  return { ok: true, data: { user: sanitizeUser(user) } };
}

export async function mockLogout() {
  await delay(80);
  const db = loadDb();
  db.currentUserId = null;
  saveDb(db);
  return { ok: true, data: { logged_out: true } };
}

export async function mockRefresh() {
  await delay(60);
  const db = loadDb();
  const user = db.users.find((u) => u.id === db.currentUserId);
  if (!user) {
    return { ok: false, error: { code: 'UNAUTHENTICATED', message: 'Session expired.' } };
  }
  return { ok: true, data: { token: `mock-token-${user.id}`, user: sanitizeUser(user) } };
}

export async function mockResetDemoData() {
  await delay(140);
  resetDb();
  return { ok: true, data: { reset: true } };
}
