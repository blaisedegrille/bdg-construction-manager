import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import EditIcon from '@mui/icons-material/Edit';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { Project, ProjectDocument } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatDateTime, formatSize } from '../format';
import { canEdit } from '../projects/useActiveProject';
import { DocumentDialog } from './DocumentDialog';
import { useDeleteDocumentMutation } from './documentsApi';
import { useFileActions } from './useFileActions';

export function DocumentTable(props: { project: Project; documents: ProjectDocument[] }) {
  const { project, documents } = props;
  const { t } = useTranslation();
  const editable = canEdit(project);
  const files = useFileActions();
  const [remove] = useDeleteDocumentMutation();
  const [editing, setEditing] = useState<ProjectDocument | null>(null);
  const [deleting, setDeleting] = useState<ProjectDocument | null>(null);
  const contentPath = ({ id }: ProjectDocument) =>
    `projects/${project.id}/documents/${id}/content`;

  return (
    <>
      <ErrorAlert error={files.error} />
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('documents.filename')}</TableCell>
              <TableCell>{t('documents.related')}</TableCell>
              <TableCell align="right">{t('documents.size')}</TableCell>
              <TableCell>{t('documents.uploaded')}</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.map((document) => (
              <TableRow key={document.id} hover>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  <Link
                    component="button"
                    type="button"
                    underline="hover"
                    disabled={files.busy}
                    onClick={() => void files.open(contentPath(document), document.filename)}
                    sx={{ textAlign: 'left' }}
                  >
                    {document.filename}
                  </Link>
                  {document.note && (
                    <Typography variant="body2" color="text.secondary">
                      {document.note}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  {[document.taskTitle, document.costName].filter(Boolean).join(', ') || '–'}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {formatSize(document.size)}
                </TableCell>
                <TableCell>
                  {formatDateTime(document.createdAt)}
                  <Typography variant="body2" color="text.secondary">
                    {document.uploadedByName}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <IconButton
                    size="small"
                    disabled={files.busy}
                    aria-label={`${t('documents.save')}: ${document.filename}`}
                    onClick={() => void files.save(contentPath(document), document.filename)}
                  >
                    <DownloadIcon fontSize="small" />
                  </IconButton>
                  {editable && (
                    <>
                      <IconButton
                        size="small"
                        aria-label={`${t('common.edit')}: ${document.filename}`}
                        onClick={() => setEditing(document)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label={`${t('common.delete')}: ${document.filename}`}
                        onClick={() => setDeleting(document)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {editing && (
        <DocumentDialog project={project} document={editing} onClose={() => setEditing(null)} />
      )}
      {deleting && (
        <ConfirmDialog
          title={t('documents.deleteTitle')}
          body={t('documents.deleteBody', { name: deleting.filename })}
          confirmLabel={t('common.delete')}
          onConfirm={() => remove({ projectId: project.id, id: deleting.id }).unwrap()}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
