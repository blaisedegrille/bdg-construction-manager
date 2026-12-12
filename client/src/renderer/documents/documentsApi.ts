import type { DocumentInput, ProjectDocument } from '@bdg/contracts';
import { api } from '../api';

const documentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    documents: build.query<ProjectDocument[], string>({
      query: (projectId) => `projects/${projectId}/documents`,
      // Documents show task and cost names.
      providesTags: ['Document', 'Task', 'Cost'],
    }),
    uploadDocument: build.mutation<
      ProjectDocument,
      { projectId: string; file: File; input: DocumentInput }
    >({
      query: ({ projectId, file, input }) => {
        const body = new FormData();
        for (const [name, value] of Object.entries(input)) if (value) body.set(name, value);
        body.set('file', file);
        return { url: `projects/${projectId}/documents`, method: 'POST', body, timeout: 300_000 };
      },
      invalidatesTags: ['Document', 'Activity'],
    }),
    updateDocument: build.mutation<
      ProjectDocument,
      { projectId: string; id: string; input: DocumentInput }
    >({
      query: ({ projectId, id, input }) => ({
        url: `projects/${projectId}/documents/${id}`,
        method: 'PUT',
        body: input,
      }),
      invalidatesTags: ['Document', 'Activity'],
    }),
    deleteDocument: build.mutation<void, { projectId: string; id: string }>({
      query: ({ projectId, id }) => ({
        url: `projects/${projectId}/documents/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Document', 'Activity'],
    }),
  }),
});

export const {
  useDocumentsQuery,
  useUploadDocumentMutation,
  useUpdateDocumentMutation,
  useDeleteDocumentMutation,
} = documentsApi;
