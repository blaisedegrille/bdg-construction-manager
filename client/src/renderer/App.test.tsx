import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api } from './api';
import { App } from './App';
import './i18n';
import { createStore } from './store';

type Answer = [status: number, body: unknown];
let routes: Record<string, Answer>;
let online: boolean;
const user = { id: 'u1', email: 'a@example.com', displayName: 'Teszt Elek' };
const credentials = { load: vi.fn(), save: vi.fn(), clear: vi.fn() };

beforeEach(() => {
  online = true;
  routes = {
    'GET /api/health': [200, { status: 'ok' }],
    'GET /api/auth/status': [200, { bootstrapped: true }],
    'GET /api/auth/me': [200, user],
    'GET /api/projects': [200, []],
    'GET /api/overview': [200, { projects: [], overdue: [], upcoming: [], activity: [] }],
  };
  vi.stubGlobal('bdg', { apiOrigin: 'http://localhost:3000', credentials });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      if (!online) throw new TypeError('down');
      const key = `${request.method} ${new URL(request.url).pathname}`;
      const [status, body] = routes[key] ?? [404, { code: 'NOT_FOUND' }];
      return Response.json(body, { status });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function renderApp(token: string | null = null) {
  const store = createStore(token);
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
  return store;
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('shows the unreachable screen until the API answers', async () => {
  online = false;
  renderApp();
  await screen.findByText('A kiszolgáló nem érhető el');
  online = true;
  fireEvent.click(screen.getByRole('button', { name: 'Újrapróbálás' }));
  await screen.findByRole('button', { name: 'Bejelentkezés' });
});

it('keeps the app and typed input when the connection drops later', async () => {
  const store = renderApp();
  await screen.findByRole('button', { name: 'Bejelentkezés' });
  type('E-mail-cím', 'a@example.com');
  online = false;
  await store.dispatch(api.endpoints.health.initiate(undefined, { forceRefetch: true }));
  await screen.findByText('A kiszolgáló nem érhető el');
  expect(screen.getByLabelText<HTMLInputElement>('E-mail-cím').value).toBe('a@example.com');
});

it('offers owner creation on first run, with Hungarian validation', async () => {
  routes['GET /api/auth/status'] = [200, { bootstrapped: false }];
  renderApp();
  fireEvent.click(await screen.findByRole('button', { name: 'Fiók létrehozása' }));
  await screen.findByText('Kötelező mező');
  await screen.findByText('Érvényes e-mail-címet adj meg');
  await screen.findByText('Legalább 10 karakter szükséges');
});

it('signs in, remembers the token and signs out', async () => {
  routes['POST /api/auth/login'] = [401, { code: 'INVALID_CREDENTIALS' }];
  renderApp();
  await screen.findByRole('button', { name: 'Bejelentkezés' });
  type('E-mail-cím', 'a@example.com');
  type('Jelszó', 'jelszo');
  fireEvent.click(screen.getByRole('button', { name: 'Bejelentkezés' }));
  await screen.findByText('Hibás e-mail-cím vagy jelszó.');

  routes['POST /api/auth/login'] = [200, { token: 'tok', user }];
  fireEvent.click(screen.getByRole('button', { name: 'Bejelentkezés' }));
  await screen.findByText('Teszt Elek');
  expect(credentials.save).toHaveBeenCalledWith('tok');

  fireEvent.click(screen.getByText('Kijelentkezés'));
  await screen.findByRole('button', { name: 'Bejelentkezés' });
  expect(credentials.clear).toHaveBeenCalled();
});

it('returns to sign-in when the saved token has expired', async () => {
  routes['GET /api/auth/me'] = [401, { code: 'UNAUTHENTICATED' }];
  renderApp('old');
  await screen.findByRole('button', { name: 'Bejelentkezés' });
  await waitFor(() => expect(credentials.clear).toHaveBeenCalled());
});
