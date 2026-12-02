import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getAuthToken, setAuthToken } from '../api';

const AuthContext = createContext(null);

async function getProfile() {
  const { data } = await api.get('/api/auth/me');
  return { ...data, role: data.role.toUpperCase() };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [profileError, setProfileError] = useState('');
  const [profileAttempt, setProfileAttempt] = useState(0);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setProfileError('');
  }, []);

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, (error) => {
      const token = getAuthToken();
      if (token && error.response?.status === 401 &&
          error.config?.headers?.Authorization === 'Bearer ' + token) {
        logout();
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, [logout]);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (token) {
      getProfile()
        .then((profile) => {
          if (active && getAuthToken() === token) setUser(profile);
        })
        .catch((error) => {
          if (!active || getAuthToken() !== token) return;
          if (error.response?.status === 401) {
            logout();
          } else {
            setProfileError('Не удалось загрузить профиль.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => { active = false; };
  }, [logout, profileAttempt]);

  function retryProfile() {
    setLoading(true);
    setProfileError('');
    setProfileAttempt((attempt) => attempt + 1);
  }

  async function startSession(endpoint, credentials) {
    const { data } = await api.post(endpoint, credentials, { skipAuth: true });
    setAuthToken(data.accessToken);
    try {
      const profile = await getProfile();
      if (getAuthToken() === data.accessToken) {
        setUser(profile);
        setProfileError('');
      }
    } catch (error) {
      if (getAuthToken() === data.accessToken) logout();
      throw error;
    }
  }

  function login(credentials) {
    return startSession('/api/auth/login', credentials);
  }

  function verifyEmail(credentials) {
    return startSession('/api/auth/verify-email', credentials);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyEmail, logout, profileError, retryProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
