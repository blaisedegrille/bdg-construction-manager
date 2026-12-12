import type { Contractor, ContractorInput } from '@bdg/contracts';
import { api } from '../api';

const contractorsApi = api.injectEndpoints({
  endpoints: (build) => ({
    contractors: build.query<Contractor[], void>({
      query: () => 'contractors',
      providesTags: ['Contractor'],
    }),
    saveContractor: build.mutation<Contractor, { id?: string; input: ContractorInput }>({
      query: ({ id, input }) => ({
        url: id ? `contractors/${id}` : 'contractors',
        method: id ? 'PUT' : 'POST',
        body: input,
      }),
      // Tasks show the contractor's name.
      invalidatesTags: ['Contractor', 'Task'],
    }),
  }),
});

export const { useContractorsQuery, useSaveContractorMutation } = contractorsApi;
