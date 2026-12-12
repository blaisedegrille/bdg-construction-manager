import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import type { Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { useFileActions } from '../documents/useFileActions';

const formats = [
  { key: 'costs', file: 'costs.csv', extension: 'csv' },
  { key: 'tasks', file: 'tasks.csv', extension: 'csv' },
  { key: 'all', file: 'project.json', extension: 'json' },
] as const;

export function ExportMenu({ project }: { project: Project }) {
  const { t } = useTranslation();
  const { save, busy, error } = useFileActions();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <ErrorAlert error={error} />
      <Button
        loading={busy}
        aria-haspopup="menu"
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {t('projects.export')}
      </Button>
      <Menu open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}>
        {formats.map(({ key, file, extension }) => (
          <MenuItem
            key={key}
            onClick={() => {
              setAnchor(null);
              void save(
                `projects/${project.id}/export/${file}`,
                `${project.name} - ${t(`projects.exportNames.${key}`)}.${extension}`,
              );
            }}
          >
            {t(`projects.exports.${key}`)}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
