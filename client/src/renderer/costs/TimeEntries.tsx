import { zodResolver } from '@hookform/resolvers/zod';
import DeleteIcon from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { type Task, type TimeEntryForm, type TimeEntryInput, timeEntrySchema } from '@bdg/contracts';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { FormField } from '../components/FormField';
import { Section } from '../components/Section';
import { formatDate, formatNumber, today } from '../format';
import { useAddTimeMutation, useDeleteTimeMutation, useTimeEntriesQuery } from './costsApi';

export function TimeEntries(props: { projectId: string; task: Task; editable: boolean }) {
  const { projectId, task, editable } = props;
  const { t } = useTranslation();
  const ids = { projectId, taskId: task.id };
  const { data: entries = [], error } = useTimeEntriesQuery(ids);
  const [add, adding] = useAddTimeMutation();
  const [remove, removing] = useDeleteTimeMutation();
  const { control, handleSubmit, reset } = useForm<TimeEntryForm, unknown, TimeEntryInput>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: { date: today(), hours: '', note: '' },
  });
  const submit = handleSubmit(async (input) => {
    const result = await add({ ...ids, input });
    if (!result.error) reset();
  });

  return (
    <Section title={t('time.title')}>
      <Typography sx={{ mb: 1 }}>
        {t('time.total', { hours: formatNumber(task.actualHours) })}
        {task.estimatedHours !== null &&
          ` ${t('time.estimate', { hours: formatNumber(task.estimatedHours) })}`}
      </Typography>
      {entries.map((entry) => (
        <Stack key={entry.id} direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <Typography sx={{ flexGrow: 1 }}>
            {formatDate(entry.date)} · {formatNumber(entry.hours)} {t('tasks.hours')} ·{' '}
            {entry.userName}
            {entry.note && ` · ${entry.note}`}
          </Typography>
          {editable && (
            <IconButton
              size="small"
              aria-label={`${t('common.delete')}: ${formatDate(entry.date)}`}
              disabled={removing.isLoading}
              onClick={() => void remove({ ...ids, id: entry.id })}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          )}
        </Stack>
      ))}
      {editable && (
        <Box
          component="form"
          noValidate
          onSubmit={(event) => void submit(event)}
          sx={{
            display: 'grid',
            gridTemplateColumns: '170px 130px 1fr auto',
            gap: 1,
            mt: 1,
            alignItems: 'start',
          }}
        >
          <FormField control={control} name="date" label={t('time.date')} type="date" />
          <FormField
            control={control}
            name="hours"
            label={t('time.hours')}
            type="number"
            suffix={t('tasks.hours')}
          />
          <FormField control={control} name="note" label={t('time.note')} />
          <Button type="submit" loading={adding.isLoading} sx={{ height: 56 }}>
            {t('common.add')}
          </Button>
        </Box>
      )}
      <ErrorAlert error={error ?? adding.error ?? removing.error} />
    </Section>
  );
}
