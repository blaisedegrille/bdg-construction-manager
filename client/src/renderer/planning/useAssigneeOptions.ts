import { useContractorsQuery } from '../contractors/contractorsApi';
import { useProjectMembersQuery } from '../projects/projectsApi';

/** Members and active contractors, plus the current assignee even if deactivated since. */
export function useAssigneeOptions(projectId: string, current?: string | null) {
  const { data: members = [] } = useProjectMembersQuery(projectId);
  const { data: contractors = [] } = useContractorsQuery();
  return [
    ...members.map((m) => ({ value: `member:${m.id}`, label: m.displayName })),
    ...contractors
      .filter((c) => c.active || current === `contractor:${c.id}`)
      .map((c) => ({
        value: `contractor:${c.id}`,
        label: c.trade ? `${c.name} (${c.trade})` : c.name,
      })),
  ];
}
