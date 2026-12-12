import type { Stage, StageInput, Task, TaskInput, TaskStatus } from '@bdg/contracts';
import { api } from '../api';

interface InProject {
  projectId: string;
}

const planningApi = api.injectEndpoints({
  endpoints: (build) => ({
    stages: build.query<Stage[], string>({
      query: (projectId) => `projects/${projectId}/stages`,
      providesTags: ['Stage'],
    }),
    saveStage: build.mutation<Stage, InProject & { id?: string; input: StageInput }>({
      query: ({ projectId, id, input }) => ({
        url: `projects/${projectId}/stages${id ? `/${id}` : ''}`,
        method: id ? 'PUT' : 'POST',
        body: input,
      }),
      invalidatesTags: ['Stage'],
    }),
    reorderStages: build.mutation<Stage[], InProject & { ids: string[] }>({
      query: ({ projectId, ids }) => ({
        url: `projects/${projectId}/stages/order`,
        method: 'PUT',
        body: { ids },
      }),
      invalidatesTags: ['Stage'],
    }),
    deleteStage: build.mutation<void, InProject & { id: string }>({
      query: ({ projectId, id }) => ({
        url: `projects/${projectId}/stages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Stage', 'Task'],
    }),
    tasks: build.query<Task[], string>({
      query: (projectId) => `projects/${projectId}/tasks`,
      providesTags: ['Task'],
    }),
    saveTask: build.mutation<Task, InProject & { id?: string; input: TaskInput }>({
      query: ({ projectId, id, input }) => ({
        url: `projects/${projectId}/tasks${id ? `/${id}` : ''}`,
        method: id ? 'PUT' : 'POST',
        body: input,
      }),
      invalidatesTags: ['Task'],
    }),
    setTaskStatus: build.mutation<Task, InProject & { id: string; status: TaskStatus }>({
      query: ({ projectId, id, status }) => ({
        url: `projects/${projectId}/tasks/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      // The card or row reacts at once; a failure rolls it back.
      async onQueryStarted({ projectId, id, status }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          planningApi.util.updateQueryData('tasks', projectId, (tasks) => {
            const task = tasks.find((candidate) => candidate.id === id);
            if (task) task.status = status;
          }),
        );
        await queryFulfilled.catch(patch.undo);
      },
      invalidatesTags: ['Task'],
    }),
    deleteTask: build.mutation<void, InProject & { id: string }>({
      query: ({ projectId, id }) => ({ url: `projects/${projectId}/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Task'],
    }),
  }),
});

export const {
  useStagesQuery,
  useSaveStageMutation,
  useReorderStagesMutation,
  useDeleteStageMutation,
  useTasksQuery,
  useSaveTaskMutation,
  useSetTaskStatusMutation,
  useDeleteTaskMutation,
} = planningApi;
