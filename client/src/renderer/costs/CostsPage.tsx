import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import { costCategories, costTypes, type Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { canEdit } from '../projects/useActiveProject';
import { CostDialog } from './CostDialog';
import { useCostsQuery } from './costsApi';
import { CostSummaryPanel } from './CostSummaryPanel';
import { CostTable } from './CostTable';

function Entries({ project }: { project: Project }) {
  const { t } = useTranslation();
  const { data: entries, error, refetch } = useCostsQuery(project.id);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!entries) return <Loading />;
  if (entries.length === 0) return <Alert severity="info">{t('costs.empty')}</Alert>;

  const text = search.trim().toLocaleLowerCase('hu');
  const visible = entries.filter(
    (entry) =>
      (!type || entry.type === type) &&
      (!category || entry.category === category) &&
      [entry.name, entry.vendor, entry.contractorName, entry.taskTitle, entry.note].some((value) =>
        (value ?? '').toLocaleLowerCase('hu').includes(text),
      ),
  );
  const select = { select: { displayEmpty: true }, inputLabel: { shrink: true } };

  return (
    <>
      <Stack direction="row" sx={{ gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          type="search"
          label={t('costs.search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flexGrow: 1, minWidth: 200 }}
        />
        <TextField
          select
          size="small"
          label={t('costs.type')}
          value={type}
          onChange={(event) => setType(event.target.value)}
          slotProps={select}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {costTypes.map((value) => (
            <MenuItem key={value} value={value}>
              {t(`costs.types.${value}`)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label={t('costs.category')}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          slotProps={select}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {costCategories.map((value) => (
            <MenuItem key={value} value={value}>
              {t(`costs.categories.${value}`)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {visible.length === 0 ? (
        <Alert severity="info">{t('costs.noMatch')}</Alert>
      ) : (
        <Paper variant="outlined">
          <CostTable project={project} entries={visible} />
        </Paper>
      )}
    </>
  );
}

export function CostsPage({ project }: { project: Project }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'summary' | 'entries'>('summary');
  const [creating, setCreating] = useState(false);
  return (
    <>
      <PageHeader
        title={t('nav.costs')}
        actions={
          canEdit(project) && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
              {t('costs.new')}
            </Button>
          )
        }
      />
      <Tabs
        value={tab}
        onChange={(_, next: typeof tab) => setTab(next)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="summary" label={t('costs.summary')} />
        <Tab value="entries" label={t('costs.entries')} />
      </Tabs>
      {tab === 'summary' ? <CostSummaryPanel project={project} /> : <Entries project={project} />}
      {creating && <CostDialog project={project} onClose={() => setCreating(false)} />}
    </>
  );
}
