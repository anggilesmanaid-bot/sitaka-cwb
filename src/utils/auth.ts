import { ThemeMode } from '../types/cahayaGizi';

export type UserRole = 'admin' | 'pengurus';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  displayName: string;
  role: UserRole;
  jabatan?: string;
  active: boolean;
  createdAt: string;
}

export interface AuthSession {
  accountId: string;
  username: string;
  displayName: string;
  role: UserRole;
  jabatan?: string;
  loginAt: string;
}

const ACCOUNTS_KEY = 'sitaka_auth_accounts_v1';
const SESSION_KEY = 'sitaka_auth_session_v1';
const THEME_KEY = 'sitaka_theme_mode_v1';

export const DEFAULT_ADMIN_ACCOUNT: UserAccount = {
  id: 'acc-admin',
  username: 'admin',
  password: 'admin123',
  displayName: 'Admin Wirabangsa',
  role: 'admin',
  jabatan: 'Super Admin Yayasan',
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hasAdmin = parsed.some((a) => a.role === 'admin');
        return hasAdmin ? parsed : [DEFAULT_ADMIN_ACCOUNT, ...parsed];
      }
    }
  } catch {
    // Fallback to default admin
  }
  return [DEFAULT_ADMIN_ACCOUNT];
}

export function saveAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota errors
  }
}

export function getCurrentSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || !parsed.accountId || !parsed.username) return null;

    // Ensure account still exists and is active
    const accounts = loadAccounts();
    const matched = accounts.find((a) => a.id === parsed.accountId);
    if (!matched || !matched.active) {
      return null;
    }
    return {
      ...parsed,
      username: matched.username,
      displayName: matched.displayName,
      role: matched.role,
      jabatan: matched.jabatan,
    };
  } catch {
    return null;
  }
}

export function setCurrentSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function authenticateUser(
  username: string,
  password: string
): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const cleanUser = username.trim().toLowerCase();
  const accounts = loadAccounts();
  const found = accounts.find((a) => a.username.trim().toLowerCase() === cleanUser);

  if (!found) {
    return { ok: false, error: 'Username tidak ditemukan.' };
  }
  if (!found.active) {
    return { ok: false, error: 'Akun ini sedang dinonaktifkan oleh Admin.' };
  }
  if (found.password !== password) {
    return { ok: false, error: 'Password tidak sesuai.' };
  }

  const session: AuthSession = {
    accountId: found.id,
    username: found.username,
    displayName: found.displayName,
    role: found.role,
    jabatan: found.jabatan,
    loginAt: new Date().toISOString(),
  };
  setCurrentSession(session);
  return { ok: true, session };
}

export function logoutSession(): void {
  setCurrentSession(null);
}

export function createPengurusAccount(input: {
  username: string;
  password: string;
  displayName: string;
  jabatan?: string;
}): { ok: true; accounts: UserAccount[] } | { ok: false; error: string } {
  const cleanUser = input.username.trim();
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (input.password.length < 4) {
    return { ok: false, error: 'Password minimal 4 karakter.' };
  }

  const accounts = loadAccounts();
  const exists = accounts.some(
    (a) => a.username.trim().toLowerCase() === cleanUser.toLowerCase()
  );
  if (exists) {
    return { ok: false, error: `Username "${cleanUser}" sudah digunakan.` };
  }

  const nextAccount: UserAccount = {
    id: `acc-pgr-${Date.now()}`,
    username: cleanUser,
    password: input.password,
    displayName: input.displayName.trim() || cleanUser,
    role: 'pengurus',
    jabatan: input.jabatan?.trim() || 'Pengurus Yayasan (Lihat Saja)',
    active: true,
    createdAt: new Date().toISOString(),
  };

  const next = [...accounts, nextAccount];
  saveAccounts(next);
  return { ok: true, accounts: next };
}

export function updateAccountCredentials(input: {
  accountId: string;
  newUsername: string;
  newPassword?: string;
  newDisplayName?: string;
}): { ok: true; accounts: UserAccount[]; updated: UserAccount } | { ok: false; error: string } {
  const cleanUser = input.newUsername.trim();
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (input.newPassword !== undefined && input.newPassword !== '' && input.newPassword.length < 4) {
    return { ok: false, error: 'Password baru minimal 4 karakter.' };
  }

  const accounts = loadAccounts();
  const duplicate = accounts.some(
    (a) =>
      a.id !== input.accountId &&
      a.username.trim().toLowerCase() === cleanUser.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `Username "${cleanUser}" sudah dipakai akun lain.` };
  }

  let updatedAcc: UserAccount | null = null;
  const next = accounts.map((a) => {
    if (a.id !== input.accountId) return a;
    updatedAcc = {
      ...a,
      username: cleanUser,
      password:
        input.newPassword && input.newPassword.length > 0 ? input.newPassword : a.password,
      displayName:
        input.newDisplayName && input.newDisplayName.trim()
          ? input.newDisplayName.trim()
          : a.displayName,
    };
    return updatedAcc;
  });

  if (!updatedAcc) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }

  saveAccounts(next);
  return { ok: true, accounts: next, updated: updatedAcc };
}

export function resetAdminToDefault(): UserAccount[] {
  const accounts = loadAccounts();
  const hasAdmin = accounts.some((a) => a.id === 'acc-admin' || a.role === 'admin');
  const next = hasAdmin
    ? accounts.map((a) =>
        a.id === 'acc-admin' || a.role === 'admin'
          ? {
              ...a,
              username: DEFAULT_ADMIN_ACCOUNT.username,
              password: DEFAULT_ADMIN_ACCOUNT.password,
              active: true,
            }
          : a
      )
    : [DEFAULT_ADMIN_ACCOUNT, ...accounts];
  saveAccounts(next);
  return next;
}

export function toggleAccountActive(accountId: string): UserAccount[] {
  const accounts = loadAccounts();
  const next = accounts.map((a) => {
    if (a.id !== accountId || a.role === 'admin') return a;
    return { ...a, active: !a.active };
  });
  saveAccounts(next);
  return next;
}

export function deleteAccount(accountId: string): UserAccount[] {
  const accounts = loadAccounts();
  const next = accounts.filter((a) => a.id !== accountId || a.role === 'admin');
  saveAccounts(next);
  return next;
}

export function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'mint' || raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Fallback
  }
  return 'mint';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore
  }
}

export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'theme-light', 'theme-mint');
  if (mode === 'dark') {
    root.classList.add('dark');
  } else if (mode === 'light') {
    root.classList.add('theme-light');
  } else {
    root.classList.add('theme-mint');
  }
}
