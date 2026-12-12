import type { Activity, Overview } from '@bdg/contracts';
import { api } from '../api';

const overviewApi = api.injectEndpoints({
  endpoints: (build) => ({
    overview: build.query<Overview, string>({
      query: (today) => ({ url: 'overview', params: { today } }),
      providesTags: ['Activity'],
    }),
    projectActivity: build.query<Activity[], string>({
      query: (projectId) => `projects/${projectId}/activity`,
      providesTags: ['Activity'],
    }),
  }),
});

export const { useOverviewQuery, useProjectActivityQuery } = overviewApi;
