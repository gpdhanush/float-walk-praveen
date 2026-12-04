import { useAuthStore } from '@/stores/authStore';
import { useLoadingStore } from '@/stores/loadingStore';

export const API_URL = import.meta.env.VITE_API_URL;

let isRefreshing = false;
let isRedirectingToLogin = false;
let failedQueue: Array<{ resolve: (value?: any) => void; reject: (reason?: any) => void }> = [];

export const expireSession = () => {
  if (isRedirectingToLogin) return;
  isRedirectingToLogin = true;
  useAuthStore.getState().clearSession();
  window.location.replace('/login');
};

const processQueue = (error: any = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      throw new Error('Failed to refresh token');
    }

    const data = await response.json();
    const user = data.data?.user;
    if (!user) return false;

    useAuthStore.getState().setAuthenticatedUser(user);
    return true;
  } catch (error) {
    console.error('Token refresh failed:', error);
    return false;
  }
}

async function handleResponse(
  response: Response,
  retryFn?: () => Promise<Response>,
  canRefresh = true
): Promise<any> {
  if (response.status === 401 && retryFn) {
    // If we are already on the login page, don't try to refresh or redirect
    if (window.location.pathname === '/login' || !canRefresh) {
        return null;
    }

    // Token might be expired, try to refresh
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshed = await refreshAccessToken();
        
        if (refreshed) {
          processQueue();
          isRefreshing = false;
          const retryResponse = await retryFn();
          return handleResponse(retryResponse);
        } else {
          processQueue(new Error('Token refresh failed'));
          isRefreshing = false;
          expireSession();
          throw new Error('Session expired. Please login again.');
        }
      } catch (error) {
        processQueue(error);
        isRefreshing = false;
        throw error;
      }
    } else {
      // Already refreshing, queue this request
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(() => retryFn().then(resp => handleResponse(resp)));
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      expireSession();
    }
    const error = await response.json().catch(() => ({ message: 'An error occurred' }));
    throw new Error(error.message || response.statusText);
  }
  
  // Handle empty responses (like 204 No Content)
  const contentType = response.headers.get('content-type');
  if (response.status === 204 || !contentType || !contentType.includes('application/json')) {
    return null;
  }
  
  return response.json();
}

async function request(
  makeRequest: () => Promise<Response>,
  canRefresh = true,
  showGlobalLoader = true
): Promise<any> {
  const { startRequest, finishRequest } = useLoadingStore.getState();
  if (showGlobalLoader) startRequest();
  try {
    const response = await makeRequest();
    return await handleResponse(response, makeRequest, canRefresh);
  } finally {
    if (showGlobalLoader) finishRequest();
  }
}

export const api = {
  get: async (endpoint: string) => {
      const makeRequest = () => fetch(`${API_URL}${endpoint}`, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      return request(makeRequest);
  },
  post: async (endpoint: string, data: any) => {
    const makeRequest = () => fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const isAuthRequest = endpoint === '/auth/login' || endpoint === '/auth/refresh';
    const canRefresh = !isAuthRequest;
    return request(makeRequest, canRefresh, !isAuthRequest);
  },
  put: async (endpoint: string, data: any) => {
    const makeRequest = () => fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
      return request(makeRequest);
  },
  patch: async (endpoint: string, data: any) => {
    const makeRequest = () => fetch(`${API_URL}${endpoint}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
      return request(makeRequest);
  },
  delete: async (endpoint: string) => {
    const makeRequest = () => fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });
      return request(makeRequest);
  },
};
