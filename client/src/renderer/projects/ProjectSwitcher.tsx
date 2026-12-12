import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../hooks';
import { projectOpened } from './activeProjectSlice';
import { useProjectsQuery } from './projectsApi';
import { useActiveProject } from './useActiveProject';

export function ProjectSwitcher() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const recent = useAppSelector((state) => state.activeProject.recent);
  const { data: projects = [] } = useProjectsQuery({});
  const { project: active } = useActiveProject();

  // An archived project can be active without being in the list.
  const options =
    active && !projects.some(({ id }) => id === active.id) ? [active, ...projects] : [...projects];
  if (options.length === 0) return null;
  const rank = (id: string) => (recent.includes(id) ? recent.indexOf(id) : recent.length);
  options.sort((a, b) => rank(a.id) - rank(b.id));

  return (
    <TextField
      select
      size="small"
      label={t('projects.select')}
      value={active?.id ?? ''}
      onChange={(event) => dispatch(projectOpened(event.target.value))}
      sx={{ m: 2, mb: 1 }}
    >
      {options.map(({ id, name }) => (
        <MenuItem key={id} value={id}>
          {name}
        </MenuItem>
      ))}
    </TextField>
  );
}
