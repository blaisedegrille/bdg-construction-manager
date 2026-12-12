import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import {
  acceptedExtension,
  type DocumentForm,
  type DocumentInput,
  documentSchema,
  fileTypes,
  MAX_FILE_BYTES,
  type Project,
  type ProjectDocument,
} from '@bdg/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { useCostsQuery } from '../costs/costsApi';
import { formatSize } from '../format';
import { useTasksQuery } from '../planning/planningApi';
import { useUpdateDocumentMutation, useUploadDocumentMutation } from './documentsApi';

const accept = Object.keys(fileTypes)
  .map((extension) => `.${extension}`)
  .join(',');

interface Props {
  project: Project;
  /** Edits this document's details; without it, the dialog uploads new files. */
  document?: ProjectDocument;
  taskId?: string;
  onClose: () => void;
}

export function DocumentDialog({ project, document, taskId, onClose }: Props) {
  const { t } = useTranslation();
  const { data: tasks = [] } = useTasksQuery(project.id);
  const { data: costs = [] } = useCostsQuery(project.id);
  const [upload, uploading] = useUploadDocumentMutation();
  const [update, updating] = useUpdateDocumentMutation();
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<DocumentForm, unknown, DocumentInput>({
    resolver: zodResolver(documentSchema),
    defaultValues: document ?? { taskId: taskId ?? '' },
  });
  const none = { value: '', label: t('common.none') };

  const choose = (chosen: File[]) => {
    const wrongType = chosen.find(({ name }) => !acceptedExtension(name));
    const tooLarge = chosen.find(({ size }) => size > MAX_FILE_BYTES);
    setProblem(
      wrongType
        ? `${wrongType.name}: ${t('errors.FILE_TYPE')}`
        : tooLarge
          ? `${tooLarge.name}: ${t('errors.FILE_TOO_LARGE')}`
          : null,
    );
    setFiles(wrongType || tooLarge ? [] : chosen);
  };

  const submit = handleSubmit(async (input) => {
    if (document) {
      const { data } = await update({ projectId: project.id, id: document.id, input });
      if (data) onClose();
      return;
    }
    if (files.length === 0) {
      setProblem((current) => current ?? t('documents.chooseFirst'));
      return;
    }
    const remaining = [...files];
    for (const file of files) {
      const { data } = await upload({ projectId: project.id, file, input });
      if (!data) return;
      // After a failure, trying again must not upload the finished ones twice.
      remaining.shift();
      setFiles([...remaining]);
    }
    onClose();
  });

  return (
    <FormDialog
      title={document ? document.filename : t('documents.upload')}
      submitLabel={document ? undefined : t('documents.upload')}
      busy={uploading.isLoading || updating.isLoading}
      error={uploading.error ?? updating.error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      {!document && (
        <>
          <Button
            component="label"
            variant="outlined"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              choose([...event.dataTransfer.files]);
            }}
            sx={{ py: 3, borderStyle: 'dashed', textTransform: 'none' }}
          >
            {files.length
              ? files.map((file) => `${file.name} (${formatSize(file.size)})`).join(', ')
              : t('documents.choose')}
            <input
              type="file"
              multiple
              accept={accept}
              aria-label={t('documents.choose')}
              onChange={(event) => choose([...(event.target.files ?? [])])}
              style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
            />
          </Button>
          {problem && <Alert severity="error">{problem}</Alert>}
        </>
      )}
      <FormField
        control={control}
        name="taskId"
        label={t('costs.task')}
        options={[none, ...tasks.map(({ id, title }) => ({ value: id, label: title }))]}
      />
      <FormField
        control={control}
        name="costEntryId"
        label={t('documents.cost')}
        options={[none, ...costs.map(({ id, name }) => ({ value: id, label: name }))]}
      />
      <FormField control={control} name="note" label={t('documents.note')} type="multiline" />
    </FormDialog>
  );
}
