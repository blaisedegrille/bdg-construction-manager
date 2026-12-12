import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { type CostBreakdownRow, costCategories, type CostTotals, type Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { Section } from '../components/Section';
import { formatMoney, formatNumber } from '../format';
import { useCostSummaryQuery } from './costsApi';

function Figure({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" component="p">
        {value}
      </Typography>
      {detail && (
        <Typography variant="body2" color="text.secondary">
          {detail}
        </Typography>
      )}
    </Paper>
  );
}

/** Difference between expected and planned cost; positive means more expensive than planned. */
function Variance({ row, currency }: { row: CostTotals; currency: string }) {
  if (!row.planned) return '–';
  const difference = row.expected - row.planned;
  const sign = difference > 0 ? '+' : '';
  const percent = formatNumber(Math.round((1000 * difference) / row.planned) / 10);
  return (
    <Box component="span" sx={{ color: difference > 0 ? 'error.main' : undefined }}>
      {sign}
      {formatMoney(difference, currency)} ({sign}
      {percent}%)
    </Box>
  );
}

export function CostSummaryPanel({ project }: { project: Project }) {
  const { t } = useTranslation();
  const { data, error, refetch } = useCostSummaryQuery(project.id);
  const [group, setGroup] = useState<'byCategory' | 'byStage' | 'byTask'>('byCategory');

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading />;

  const { total } = data;
  const money = (amount: number) => formatMoney(amount, project.currency);
  const net = (amount: number) =>
    t('costs.net', { amount: money(Math.round(amount / (1 + project.vatPercent / 100))) });
  const remaining = project.budget === null ? null : project.budget - total.expected;
  const labelOf = ({ key, label }: CostBreakdownRow) => {
    const category = costCategories.find((candidate) => candidate === key);
    return category ? t(`costs.categories.${category}`) : (label ?? t('costs.unassigned'));
  };

  return (
    <>
      {remaining !== null && remaining < 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('costs.overBudget', { amount: money(-remaining) })}
        </Alert>
      )}
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          mb: 2,
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        }}
      >
        <Figure
          label={t('projects.budget')}
          value={project.budget === null ? '–' : money(project.budget)}
          detail={remaining === null ? undefined : t('costs.remaining', { amount: money(remaining) })}
        />
        <Figure label={t('costs.planned')} value={money(total.planned)} detail={net(total.planned)} />
        <Figure
          label={t('costs.committed')}
          value={money(total.committed)}
          detail={net(total.committed)}
        />
        <Figure label={t('costs.paid')} value={money(total.paid)} detail={net(total.paid)} />
        <Figure
          label={t('costs.expected')}
          value={money(total.expected)}
          detail={t('costs.expectedHint')}
        />
        <Figure
          label={t('costs.hours')}
          value={`${formatNumber(data.actualHours)} ${t('tasks.hours')}`}
          detail={t('costs.estimatedHours', { hours: formatNumber(data.estimatedHours) })}
        />
      </Box>
      <Section
        title={t('costs.breakdown')}
        actions={
          <ToggleButtonGroup
            exclusive
            size="small"
            value={group}
            onChange={(_, next: typeof group | null) => next && setGroup(next)}
          >
            <ToggleButton value="byCategory">{t('costs.category')}</ToggleButton>
            <ToggleButton value="byStage">{t('tasks.stage')}</ToggleButton>
            <ToggleButton value="byTask">{t('costs.task')}</ToggleButton>
          </ToggleButtonGroup>
        }
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell />
                <TableCell align="right">{t('costs.planned')}</TableCell>
                <TableCell align="right">{t('costs.committed')}</TableCell>
                <TableCell align="right">{t('costs.paid')}</TableCell>
                <TableCell align="right">{t('costs.expected')}</TableCell>
                <TableCell align="right">{t('costs.variance')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data[group].map((row) => (
                <TableRow key={row.key}>
                  <TableCell>{labelOf(row)}</TableCell>
                  <TableCell align="right">{money(row.planned)}</TableCell>
                  <TableCell align="right">{money(row.committed)}</TableCell>
                  <TableCell align="right">{money(row.paid)}</TableCell>
                  <TableCell align="right">{money(row.expected)}</TableCell>
                  <TableCell align="right">
                    <Variance row={row} currency={project.currency} />
                  </TableCell>
                </TableRow>
              ))}
              <TableRow sx={{ '& td': { fontWeight: 'fontWeightBold' } }}>
                <TableCell>{t('costs.total')}</TableCell>
                <TableCell align="right">{money(total.planned)}</TableCell>
                <TableCell align="right">{money(total.committed)}</TableCell>
                <TableCell align="right">{money(total.paid)}</TableCell>
                <TableCell align="right">{money(total.expected)}</TableCell>
                <TableCell align="right">
                  <Variance row={total} currency={project.currency} />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Section>
    </>
  );
}
