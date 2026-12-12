import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { taskStatuses } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';
import { useStagesQuery } from './planningApi';
import { NO_STAGE, type TaskFilter } from './taskUtils';
import { useAssigneeOptions } from './useAssigneeOptions';

interface Props {
  projectId: string;
  filter: TaskFilter;
  onChange: (filter: TaskFilter) => void;
  /** The board has one column per status, so filtering by status makes no sense there. */
  hideStatus?: boolean;
}

export function TaskFilters({ projectId, filter, onChange, hideStatus }: Props) {
  const { t } = useTranslation();
  const { data: stages = [] } = useStagesQuery(projectId);
  const assignees = useAssigneeOptions(projectId);

  const select = (
    key: 'stage' | 'status' | 'assignee',
    options: { value: string; label: string }[],
  ) => (
    <TextField
      select
      size="small"
      label={t(`tasks.${key}`)}
      value={filter[key]}
      onChange={(event) => onChange({ ...filter, [key]: event.target.value })}
      sx={{ minWidth: 150 }}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">{t('common.all')}</MenuItem>
      {options.map(({ value, label }) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
  );

  return (
    <Stack direction="row" sx={{ gap: 2, mb: 2, flexWrap: 'wrap' }}>
      <TextField
        size="small"
        type="search"
        label={t('tasks.search')}
        value={filter.search}
        onChange={(event) => onChange({ ...filter, search: event.target.value })}
        sx={{ flexGrow: 1, minWidth: 200 }}
      />
      {select('stage', [
        ...stages.map(({ id, name }) => ({ value: id, label: name })),
        { value: NO_STAGE, label: t('tasks.noStage') },
      ])}
      {!hideStatus &&
        select(
          'status',
          taskStatuses.map((value) => ({ value, label: t(`tasks.statuses.${value}`) })),
        )}
      {select('assignee', assignees)}
      <FormControlLabel
        label={t('tasks.overdueOnly')}
        control={
          <Switch
            checked={filter.overdueOnly}
            onChange={(_, overdueOnly) => onChange({ ...filter, overdueOnly })}
          />
        }
      />
    </Stack>
  );
}
