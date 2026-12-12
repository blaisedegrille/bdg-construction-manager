import type { Project, ProjectInput, ProjectMember } from '@bdg/contracts';
import { api } from '../api';

const projectsApi = api.injectEndpoints({
  endpoints: (build) => ({
    projects: build.query<Project[], { q?: string; archived?: boolean }>({
      query: (params) => ({ url: 'projects', params }),
      providesTags: ['Project'],
    }),
    project: build.query<Project, string>({
      query: (id) => `projects/${id}`,
      providesTags: ['Project'],
    }),
    projectMembers: build.query<ProjectMember[], string>({
      query: (id) => `projects/${id}/members`,
      providesTags: ['Project'],
    }),
    createProject: build.mutation<Project, ProjectInput>({
      query: (body) => ({ url: 'projects', method: 'POST', body }),
      invalidatesTags: ['Project', 'Activity'],
    }),
    updateProject: build.mutation<Project, { id: string; input: ProjectInput }>({
      query: ({ id, input }) => ({ url: `projects/${id}`, method: 'PUT', body: input }),
      invalidatesTags: ['Project', 'Activity'],
    }),
    setProjectArchived: build.mutation<Project, { id: string; archived: boolean }>({
      query: ({ id, archived }) => ({
        url: `projects/${id}/${archived ? 'archive' : 'unarchive'}`,
        method: 'POST',
      }),
      invalidatesTags: ['Project', 'Activity'],
    }),
  }),
});

export const {
  useProjectsQuery,
  useProjectQuery,
  useProjectMembersQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useSetProjectArchivedMutation,
} = projectsApi;
