import type {
  CostEntry,
  CostEntryInput,
  CostSummary,
  TimeEntry,
  TimeEntryInput,
} from '@bdg/contracts';
import { api } from '../api';

const costsApi = api.injectEndpoints({
  endpoints: (build) => ({
    costs: build.query<CostEntry[], string>({
      query: (projectId) => `projects/${projectId}/costs`,
      // Entries show task and contractor names.
      providesTags: ['Cost', 'Task', 'Contractor'],
    }),
    costSummary: build.query<CostSummary, string>({
      query: (projectId) => `projects/${projectId}/costs/summary`,
      providesTags: ['Cost', 'Task', 'Stage', 'Time'],
    }),
    saveCost: build.mutation<CostEntry, { projectId: string; id?: string; input: CostEntryInput }>({
      query: ({ projectId, id, input }) => ({
        url: `projects/${projectId}/costs${id ? `/${id}` : ''}`,
        method: id ? 'PUT' : 'POST',
        body: input,
      }),
      invalidatesTags: ['Cost', 'Activity'],
    }),
    deleteCost: build.mutation<void, { projectId: string; id: string }>({
      query: ({ projectId, id }) => ({ url: `projects/${projectId}/costs/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Cost', 'Activity'],
    }),
    timeEntries: build.query<TimeEntry[], { projectId: string; taskId: string }>({
      query: ({ projectId, taskId }) => `projects/${projectId}/tasks/${taskId}/time`,
      providesTags: ['Time'],
    }),
    addTime: build.mutation<void, { projectId: string; taskId: string; input: TimeEntryInput }>({
      query: ({ projectId, taskId, input }) => ({
        url: `projects/${projectId}/tasks/${taskId}/time`,
        method: 'POST',
        body: input,
      }),
      invalidatesTags: ['Time', 'Task', 'Activity'],
    }),
    deleteTime: build.mutation<void, { projectId: string; taskId: string; id: string }>({
      query: ({ projectId, taskId, id }) => ({
        url: `projects/${projectId}/tasks/${taskId}/time/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Time', 'Task', 'Activity'],
    }),
  }),
});

export const {
  useCostsQuery,
  useCostSummaryQuery,
  useSaveCostMutation,
  useDeleteCostMutation,
  useTimeEntriesQuery,
  useAddTimeMutation,
  useDeleteTimeMutation,
} = costsApi;
