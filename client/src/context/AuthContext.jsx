import { createContext, useEffect, useReducer } from 'react';
import { api, tokenStore } from '../api/client.js';

export const AuthContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'login':
      return { status: 'authenticated', user: action.user };
    case 'logout':
      return { status: 'anonymous', user: null };
    case 'update':
      return { ...state, user: { ...state.user, ...action.fields } };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, {
    status: tokenStore.get() ? 'loading' : 'anonymous',
    user: null,
  });

  useEffect(() => {
    const token = tokenStore.get();
    if (!token) return;
    const controller = new AbortController();
    const current = () => !controller.signal.aborted && token === tokenStore.get();

    api.get('/auth/me', { signal: controller.signal })
      .then(({ user }) => {
        if (current()) dispatch({ type: 'login', user });
      })
      .catch((error) => {
        if (!current()) return;
        if (error.status === 401 || error.status === 404) tokenStore.clear();
        dispatch({ type: 'logout' });
      });
    return () => controller.abort();
  }, []);

  async function authenticate(path, fields) {
    const { token, user } = await api.post(path, fields);
    tokenStore.set(token);
    dispatch({ type: 'login', user });
  }

  function logout() {
    tokenStore.clear();
    dispatch({ type: 'logout' });
  }

  const value = {
    ...state,
    isLoggedIn: state.status === 'authenticated',
    login: (email, password) => authenticate('/auth/login', { email, password }),
    register: (fields) => authenticate('/auth/register', fields),
    logout,
    updateUser: (fields) => dispatch({ type: 'update', fields }),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
