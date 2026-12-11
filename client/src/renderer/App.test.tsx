import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { api } from './api';
import { App } from './App';
import './i18n';
import { createStore } from './store';

const ok = () => new Response('{"status":"ok"}', { headers: { 'Content-Type': 'application/json' } });

function renderApp() {
  return render(
    <Provider store={createStore()}>
      <App />
    </Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows the app when the API answers', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ok()));
  renderApp();
  expect(await screen.findByRole('heading', { name: 'BDG Felújításkezelő' })).toBeTruthy();
});

it('shows the unreachable screen until the API answers', async () => {
  const fetchMock = vi.fn<() => Promise<Response>>().mockRejectedValue(new TypeError('down'));
  vi.stubGlobal('fetch', fetchMock);
  renderApp();
  await screen.findByText('A kiszolgáló nem érhető el');

  fetchMock.mockImplementation(async () => ok());
  fireEvent.click(screen.getByRole('button', { name: 'Újrapróbálás' }));
  expect(await screen.findByRole('heading', { name: 'BDG Felújításkezelő' })).toBeTruthy();
});

it('keeps the app mounted when the connection drops later', async () => {
  const fetchMock = vi.fn<() => Promise<Response>>(async () => ok());
  vi.stubGlobal('fetch', fetchMock);
  const store = createStore();
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
  const heading = await screen.findByRole('heading', { name: 'BDG Felújításkezelő' });

  fetchMock.mockRejectedValue(new TypeError('down'));
  await store.dispatch(api.endpoints.health.initiate(undefined, { forceRefetch: true }));
  await screen.findByText('A kiszolgáló nem érhető el');
  expect(heading.isConnected).toBe(true);
});
