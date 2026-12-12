import UploadIcon from '@mui/icons-material/Upload';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import type { Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { canEdit } from '../projects/useActiveProject';
import { DocumentDialog } from './DocumentDialog';
import { useDocumentsQuery } from './documentsApi';
import { DocumentTable } from './DocumentTable';

export function DocumentsPage({ project }: { project: Project }) {
  const { t } = useTranslation();
  const { data: documents, error, refetch } = useDocumentsQuery(project.id);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const text = search.trim().toLocaleLowerCase('hu');
  const visible = documents?.filter((document) =>
    [document.filename, document.note, document.taskTitle, document.costName].some((value) =>
      (value ?? '').toLocaleLowerCase('hu').includes(text),
    ),
  );

  return (
    <>
      <PageHeader
        title={t('nav.documents')}
        actions={
          canEdit(project) && (
            <Button
              variant="contained"
              startIcon={<UploadIcon />}
              onClick={() => setUploading(true)}
            >
              {t('documents.upload')}
            </Button>
          )
        }
      />
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {!documents && !error && <Loading />}
      {documents?.length === 0 && <Alert severity="info">{t('documents.empty')}</Alert>}
      {!!documents?.length && (
        <TextField
          size="small"
          type="search"
          label={t('documents.search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ mb: 2, width: 420, maxWidth: '100%' }}
        />
      )}
      {!!documents?.length && visible?.length === 0 && (
        <Alert severity="info">{t('projects.noMatch')}</Alert>
      )}
      {!!visible?.length && (
        <Paper variant="outlined">
          <DocumentTable project={project} documents={visible} />
        </Paper>
      )}
      {uploading && <DocumentDialog project={project} onClose={() => setUploading(false)} />}
    </>
  );
}
