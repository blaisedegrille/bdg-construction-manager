import Button from '@mui/material/Button';
import type { Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Section } from '../components/Section';
import { canEdit } from '../projects/useActiveProject';
import { DocumentDialog } from './DocumentDialog';
import { useDocumentsQuery } from './documentsApi';
import { DocumentTable } from './DocumentTable';

export function TaskDocuments({ project, taskId }: { project: Project; taskId: string }) {
  const { t } = useTranslation();
  const { data = [], error } = useDocumentsQuery(project.id);
  const [uploading, setUploading] = useState(false);
  const documents = data.filter((document) => document.taskId === taskId);
  return (
    <Section
      title={t('nav.documents')}
      actions={
        canEdit(project) && (
          <Button onClick={() => setUploading(true)}>{t('documents.upload')}</Button>
        )
      }
    >
      <ErrorAlert error={error} />
      {documents.length > 0 ? <DocumentTable project={project} documents={documents} /> : '–'}
      {uploading && (
        <DocumentDialog project={project} taskId={taskId} onClose={() => setUploading(false)} />
      )}
    </Section>
  );
}
