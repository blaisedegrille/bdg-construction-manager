import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  type Activity,
  type ActivityChange,
  costCategories,
  costTypes,
  projectStatuses,
  taskPriorities,
  taskStatuses,
} from '@bdg/contracts';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '../format';
import { hu } from '../i18n/hu';

type Field = keyof typeof hu.activity.fields;
const isField = (field: string): field is Field => field in hu.activity.fields;
const MONEY = ['budget', 'plannedCost', 'amount'];

function formatValue(t: TFunction, field: string, value: ActivityChange['to'], currency: string) {
  if (value === null || value === undefined) return '–';
  if (typeof value === 'boolean') return t(value ? 'common.yes' : 'common.no');
  if (typeof value === 'number') {
    return MONEY.includes(field) ? formatMoney(value, currency) : formatNumber(value);
  }
  if (field === 'date' || field.endsWith('Date')) return formatDate(value);
  const taskStatus = taskStatuses.find((status) => status === value);
  const projectStatus = projectStatuses.find((status) => status === value);
  const priority = taskPriorities.find((candidate) => candidate === value);
  if (field === 'status' && taskStatus) return t(`tasks.statuses.${taskStatus}`);
  if (field === 'status' && projectStatus) return t(`projects.statuses.${projectStatus}`);
  if (field === 'priority' && priority) return t(`tasks.priorities.${priority}`);
  const costType = costTypes.find((type) => type === value);
  const category = costCategories.find((candidate) => candidate === value);
  if (field === 'type' && costType) return t(`costs.types.${costType}`);
  if (field === 'category' && category) return t(`costs.categories.${category}`);
  return value;
}

export function ActivityList(props: { items: Activity[]; showProject?: boolean }) {
  const { items, showProject } = props;
  const { t } = useTranslation();
  if (items.length === 0) return <Typography>{t('activity.empty')}</Typography>;

  const describe = ({ field, from, to }: ActivityChange, currency: string) => {
    const name = isField(field) ? t(`activity.fields.${field}`) : field;
    if (from === undefined && to === undefined) return name;
    return `${name}: ${formatValue(t, field, from, currency)} → ${formatValue(t, field, to, currency)}`;
  };

  return (
    <Stack component="ul" sx={{ gap: 1.5, m: 0, p: 0, listStyle: 'none' }}>
      {items.map((item) => (
        <Box component="li" key={item.id}>
          <Typography>
            <strong>{item.label}</strong> ({t(`activity.entities.${item.entity}`)}):{' '}
            {t(`activity.actions.${item.action}`)}
          </Typography>
          {item.changes.length > 0 && (
            <Typography variant="body2">
              {item.changes.map((change) => describe(change, item.currency)).join('; ')}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary">
            {item.userName} · {formatDateTime(item.createdAt)}
            {showProject && item.entity !== 'PROJECT' && ` · ${item.projectName}`}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}
