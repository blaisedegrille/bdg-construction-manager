import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from '../hooks';
import { useProjectQuery } from './projectsApi';

/** The project that the Tasks, Costs and Documents pages work on. */
export function useActiveProject() {
  const id = useAppSelector((state) => state.activeProject.recent[0]);
  const { currentData: project, isLoading } = useProjectQuery(id ?? skipToken);
  return { project, isLoading };
}

export const canEdit = (project: { role: string; archivedAt: string | null }) =>
  project.role !== 'VIEWER' && project.archivedAt === null;
