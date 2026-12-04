import { create } from 'zustand';
import { api } from '@/services/api';

export type Role = 'admin' | 'employee';

export interface User {
  id: string;
  email: string;
  role: Role;
  name: string;
}

interface ApiUser extends Omit<User, 'role'> {
  role: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setAuthenticatedUser: (user: ApiUser) => void;
  restoreSession: () => Promise<void>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<boolean>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

function removeLegacyBrowserData(): void {
  const legacyKeys = [
    'auth-store',
    'settings-store',
    'floatwalk_remembered_email',
    'floatwalk_remember_me',
  ];

  for (const getStorage of [
    () => window.localStorage,
    () => window.sessionStorage,
  ]) {
    try {
      const storage = getStorage();
      legacyKeys.forEach((key) => storage.removeItem(key));
    } catch (error) {
      console.warn('Could not clear legacy browser data:', error);
    }
  }
}

if (typeof window !== 'undefined') {
  removeLegacyBrowserData();
}

function normalizeUser(user: ApiUser): User {
  const role = user.role.toLowerCase();
  if (role !== 'admin' && role !== 'employee') {
    throw new Error('Unsupported user role returned by the server');
  }
  return { ...user, role };
}

export const useAuthStore = create<AuthState>()((set, get) => {
  const setAuthenticatedUser = (user: ApiUser) => {
    set({
      user: normalizeUser(user),
      isAuthenticated: true,
      isInitialized: true,
    });
  };

  const clearSession = () => {
    set({ user: null, isAuthenticated: false, isInitialized: true });
  };

  return {
    user: null,
    isAuthenticated: false,
    isInitialized: false,
    setAuthenticatedUser,
    restoreSession: async () => {
      if (get().isInitialized) return;

      try {
        const response = await api.post('/auth/refresh', {});
        const user = response?.data?.user;
        if (response?.success && user) {
          setAuthenticatedUser(user);
          return;
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
      }

      clearSession();
    },
    login: async (email, password, rememberMe) => {
      const response = await api.post('/auth/login', { email, password, rememberMe });
      if (!response?.success || !response.data?.user) return false;

      const session = await api.post('/auth/refresh', {});
      const user = session?.data?.user;
      if (!session?.success || !user) {
        throw new Error('Login succeeded, but the secure session cookie was not accepted by the API.');
      }

      setAuthenticatedUser(user);
      return true;
    },
    logout: async () => {
      try {
        await api.post('/auth/logout', {});
      } catch (error) {
        console.error('Logout request failed:', error);
      } finally {
        clearSession();
      }
    },
    clearSession,
  };
});
