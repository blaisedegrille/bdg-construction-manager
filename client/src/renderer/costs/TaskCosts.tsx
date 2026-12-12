import Button from '@mui/material/Button';
import type { Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Section } from '../components/Section';
import { canEdit } from '../projects/useActiveProject';
import { CostDialog } from './CostDialog';
import { useCostsQuery } from './costsApi';
import { CostTable } from './CostTable';

export function TaskCosts({ project, taskId }: { project: Project; taskId: string }) {
  const { t } = useTranslation();
  const { data = [], error } = useCostsQuery(project.id);
  const [creating, setCreating] = useState(false);
  const entries = data.filter((entry) => entry.taskId === taskId);
  return (
    <Section
      title={t('nav.costs')}
      actions={
        canEdit(project) && <Button onClick={() => setCreating(true)}>{t('costs.new')}</Button>
      }
    >
      <ErrorAlert error={error} />
      {entries.length > 0 ? <CostTable project={project} entries={entries} hideTask /> : '–'}
      {creating && (
        <CostDialog project={project} taskId={taskId} onClose={() => setCreating(false)} />
      )}
    </Section>
  );
}
