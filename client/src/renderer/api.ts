import type {
  AuthSession,
  AuthStatus,
  BootstrapInput,
  CurrentUser,
  LoginInput,
} from '@bdg/contracts';
import {
  type BaseQueryFn,
  createApi,
  fetchBaseQuery,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { type AuthState, signedOut } from './auth/authSlice';

export const apiUrl = `${window.bdg?.apiOrigin ?? 'http://localhost:3000'}/api`;
const tokenOf = (state: unknown) => (state as { auth: AuthState }).auth.token;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: apiUrl,
  timeout: 10_000,
  prepareHeaders: (headers, { getState }) => {
    const token = tokenOf(getState());
    if (token) headers.set('Authorization', `Bearer ${token}`);
  },
});

/** An expired or revoked token returns the user to the sign-in screen. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  store,
  extra,
) => {
  const token = tokenOf(store.getState());
  const result = await rawBaseQuery(args, store, extra);
  const code = (result.error?.data as { code?: string } | undefined)?.code;
  // Ignore late answers that belong to a previous session.
  if (code === 'UNAUTHENTICATED' && token && token === tokenOf(store.getState())) {
    store.dispatch(signedOut());
  }
  return result;
};

export const api = createApi({
  reducerPath: 'api',
  tagTypes: ['Project', 'Stage', 'Task', 'Contractor', 'Milestone', 'Comment', 'Activity', 'Cost', 'Time', 'Document'],
  baseQuery,
  endpoints: (build) => ({
    health: build.query<{ status: 'ok' }, void>({ query: () => 'health' }),
    authStatus: build.query<AuthStatus, void>({ query: () => 'auth/status' }),
    me: build.query<CurrentUser, void>({ query: () => 'auth/me' }),
    bootstrap: build.mutation<AuthSession, BootstrapInput>({
      query: (body) => ({ url: 'auth/bootstrap', method: 'POST', body }),
    }),
    login: build.mutation<AuthSession, LoginInput>({
      query: (body) => ({ url: 'auth/login', method: 'POST', body }),
    }),
  }),
});

export const {
  useHealthQuery,
  useAuthStatusQuery,
  useMeQuery,
  useBootstrapMutation,
  useLoginMutation,
} = api;
