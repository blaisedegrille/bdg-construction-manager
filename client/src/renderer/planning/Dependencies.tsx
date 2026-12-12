import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import type { Task } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { ErrorAlert } from '../components/ErrorAlert';
import { Section } from '../components/Section';
import { useSetDependenciesMutation } from './planningApi';
import { dependencyWarnings } from './taskUtils';

interface Props {
  projectId: string;
  task: Task;
  tasks: Task[];
  editable: boolean;
}

export function Dependencies({ projectId, task, tasks, editable }: Props) {
  const { t } = useTranslation();
  const [save, { isLoading, error }] = useSetDependenciesMutation();
  const selected = tasks.filter(({ id }) => task.prerequisiteIds.includes(id));

  return (
    <Section title={t('tasks.dependencies')}>
      <Stack sx={{ gap: 1 }}>
        {dependencyWarnings(task, tasks).map(({ key, title }) => (
          <Alert key={key + title} severity="warning">
            {t(`tasks.${key}`, { title })}
          </Alert>
        ))}
        {selected.length === 0 && !editable && t('tasks.noDependencies')}
        {selected.map(({ id, title, status }) => (
          <span key={id}>
            <Link component={RouterLink} to={`/tasks/${id}`} underline="hover">
              {title}
            </Link>{' '}
            ({t(`tasks.statuses.${status}`)})
          </span>
        ))}
        {editable && (
          <Autocomplete
            multiple
            size="small"
            options={tasks.filter(({ id }) => id !== task.id)}
            value={selected}
            disabled={isLoading}
            getOptionLabel={({ title }) => title}
            getOptionKey={({ id }) => id}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            onChange={(_, next) =>
              void save({ projectId, id: task.id, prerequisiteIds: next.map(({ id }) => id) })
            }
            renderInput={(params) => <TextField {...params} label={t('tasks.dependenciesHint')} />}
            noOptionsText={t('tasks.noMatch')}
          />
        )}
        <ErrorAlert error={error} />
      </Stack>
    </Section>
  );
}
