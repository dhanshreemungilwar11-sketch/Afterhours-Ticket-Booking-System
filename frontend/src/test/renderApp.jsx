import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../App';
import { login } from '../services/authService';
import { saveSession } from '../services/tokenStorage';
import { getDb, persist } from '../services/mock/mockDb';

export const DEMO = {
  customer: { email: 'asha@afterhours.dev', password: 'Asha@2026' },
  admin: { email: 'admin@afterhours.dev', password: 'Admin@2026' },
};

/** Logs in through the (mock) API and stores the session, like a real login would. */
export async function signIn(role = 'customer') {
  saveSession(await login(DEMO[role]));
}

/** Renders the whole app at `route` with all providers. */
export function renderApp(route = '/') {
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { user, ...utils };
}

/** Changes the mock database directly, to simulate another user acting at the same time. */
export function changeServerData(mutate) {
  mutate(getDb());
  persist();
}
