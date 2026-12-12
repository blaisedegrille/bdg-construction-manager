import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { formatMoney, formatPeriod } from '../format';
import { ProjectDialog } from './ProjectDialog';
import { useProjectsQuery } from './projectsApi';

export function ProjectsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const q = useDeferredValue(search.trim());
  const { data: projects, error, refetch } = useProjectsQuery({ q, archived });

  return (
    <>
      <PageHeader
        title={t('nav.projects')}
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
            {t('projects.new')}
          </Button>
        }
      />
      <Stack direction="row" sx={{ gap: 2, mb: 3 }}>
        <TextField
          size="small"
          type="search"
          label={t('projects.search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flexGrow: 1, maxWidth: 420 }}
        />
        <ToggleButtonGroup
          exclusive
          size="small"
          value={archived}
          onChange={(_, value: boolean | null) => value !== null && setArchived(value)}
        >
          <ToggleButton value={false}>{t('projects.active')}</ToggleButton>
          <ToggleButton value={true}>{t('projects.archived')}</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {!projects && !error && <Loading />}
      {projects?.length === 0 && (
        <Alert severity="info">{t(q || archived ? 'projects.noMatch' : 'projects.empty')}</Alert>
      )}
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}
      >
        {projects?.map((project) => (
          <Card key={project.id} variant="outlined">
            <CardActionArea component={Link} to={`/projects/${project.id}`} sx={{ height: '100%' }}>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                  <Typography variant="h6" component="h2" noWrap>
                    {project.name}
                  </Typography>
                  <Chip size="small" label={t(`projects.statuses.${project.status}`)} />
                </Stack>
                <Typography color="text.secondary" noWrap>
                  {project.location ?? '–'}
                </Typography>
                <Typography variant="body2" sx={{ mt: 2 }}>
                  {formatPeriod(project.startDate, project.endDate)}
                </Typography>
                <Typography variant="body2">
                  {project.budget === null ? '–' : formatMoney(project.budget, project.currency)}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
      {creating && (
        <ProjectDialog
          onClose={() => setCreating(false)}
          onSaved={({ id }) => void navigate(`/projects/${id}`)}
        />
      )}
    </>
  );
}
