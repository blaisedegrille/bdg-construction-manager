import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import type { Project } from '@bdg/contracts';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Loading } from '../components/Loading';
import { useActiveProject } from './useActiveProject';

/** Remounts its content per project, so no page state leaks from one project to another. */
export function RequireProject({ children }: { children: (project: Project) => ReactNode }) {
  const { t } = useTranslation();
  const { project, isLoading } = useActiveProject();
  if (isLoading) return <Loading />;
  if (!project) {
    return (
      <Alert
        severity="info"
        action={
          <Button color="inherit" component={Link} to="/projects">
            {t('projects.goToProjects')}
          </Button>
        }
      >
        {t('projects.selectFirst')}
      </Alert>
    );
  }
  return <div key={project.id}>{children(project)}</div>;
}
