import type {
  Comment,
  Milestone,
  MilestoneInput,
  Stage,
  StageInput,
  Task,
  TaskInput,
  TaskStatus,
} from '@bdg/contracts';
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
      invalidatesTags: ['Stage', 'Activity'],
    }),
    reorderStages: build.mutation<Stage[], InProject & { ids: string[] }>({
      query: ({ projectId, ids }) => ({
        url: `projects/${projectId}/stages/order`,
        method: 'PUT',
        body: { ids },
      }),
      invalidatesTags: ['Stage', 'Activity'],
    }),
    deleteStage: build.mutation<void, InProject & { id: string }>({
      query: ({ projectId, id }) => ({
        url: `projects/${projectId}/stages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Stage', 'Task', 'Activity'],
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
      invalidatesTags: ['Task', 'Activity'],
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
      invalidatesTags: ['Task', 'Activity'],
    }),
    deleteTask: build.mutation<void, InProject & { id: string }>({
      query: ({ projectId, id }) => ({ url: `projects/${projectId}/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Task', 'Activity'],
    }),
    setDependencies: build.mutation<Task, InProject & { id: string; prerequisiteIds: string[] }>({
      query: ({ projectId, id, prerequisiteIds }) => ({
        url: `projects/${projectId}/tasks/${id}/dependencies`,
        method: 'PUT',
        body: { prerequisiteIds },
      }),
      invalidatesTags: ['Task', 'Activity'],
    }),
    comments: build.query<Comment[], InProject & { taskId: string }>({
      query: ({ projectId, taskId }) => `projects/${projectId}/tasks/${taskId}/comments`,
      providesTags: ['Comment'],
    }),
    addComment: build.mutation<void, InProject & { taskId: string; body: string }>({
      query: ({ projectId, taskId, body }) => ({
        url: `projects/${projectId}/tasks/${taskId}/comments`,
        method: 'POST',
        body: { body },
      }),
      invalidatesTags: ['Comment', 'Activity'],
    }),
    deleteComment: build.mutation<void, InProject & { taskId: string; id: string }>({
      query: ({ projectId, taskId, id }) => ({
        url: `projects/${projectId}/tasks/${taskId}/comments/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Comment'],
    }),
    milestones: build.query<Milestone[], string>({
      query: (projectId) => `projects/${projectId}/milestones`,
      providesTags: ['Milestone'],
    }),
    saveMilestone: build.mutation<Milestone, InProject & { id?: string; input: MilestoneInput }>({
      query: ({ projectId, id, input }) => ({
        url: `projects/${projectId}/milestones${id ? `/${id}` : ''}`,
        method: id ? 'PUT' : 'POST',
        body: input,
      }),
      invalidatesTags: ['Milestone', 'Activity'],
    }),
    deleteMilestone: build.mutation<void, InProject & { id: string }>({
      query: ({ projectId, id }) => ({
        url: `projects/${projectId}/milestones/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Milestone', 'Activity'],
    }),
  }),
});

export const {
  useSetDependenciesMutation,
  useCommentsQuery,
  useAddCommentMutation,
  useDeleteCommentMutation,
  useMilestonesQuery,
  useSaveMilestoneMutation,
  useDeleteMilestoneMutation,
  useStagesQuery,
  useSaveStageMutation,
  useReorderStagesMutation,
  useDeleteStageMutation,
  useTasksQuery,
  useSaveTaskMutation,
  useSetTaskStatusMutation,
  useDeleteTaskMutation,
} = planningApi;
