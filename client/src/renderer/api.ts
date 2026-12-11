import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const apiOrigin = window.bdg?.apiOrigin ?? 'http://localhost:3000';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: `${apiOrigin}/api`, timeout: 10_000 }),
  endpoints: (build) => ({
    health: build.query<{ status: 'ok' }, void>({ query: () => 'health' }),
  }),
});

export const { useHealthQuery } = api;
