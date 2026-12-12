import DeleteIcon from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Section } from '../components/Section';
import { formatDateTime } from '../format';
import { useAddCommentMutation, useCommentsQuery, useDeleteCommentMutation } from './planningApi';

export function Comments(props: { projectId: string; taskId: string; editable: boolean }) {
  const { projectId, taskId, editable } = props;
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const { data: comments = [], error } = useCommentsQuery({ projectId, taskId });
  const [add, adding] = useAddCommentMutation();
  const [remove, removing] = useDeleteCommentMutation();

  const submit = async () => {
    const result = await add({ projectId, taskId, body: text });
    if (!result.error) setText('');
  };

  return (
    <Section title={t('tasks.comments')}>
      <Stack sx={{ gap: 2 }}>
        {comments.map((comment) => (
          <Stack key={comment.id} direction="row" sx={{ alignItems: 'flex-start' }}>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {comment.authorName} · {formatDateTime(comment.createdAt)}
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {comment.body}
              </Typography>
            </Box>
            {comment.own && editable && (
              <IconButton
                size="small"
                aria-label={t('tasks.deleteComment')}
                disabled={removing.isLoading}
                onClick={() => void remove({ projectId, taskId, id: comment.id })}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        ))}
        {comments.length === 0 && !editable && '–'}
        {editable && (
          <Box
            component="form"
            sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}
            onSubmit={(event) => {
              event.preventDefault();
              if (text.trim()) void submit();
            }}
          >
            <TextField
              size="small"
              fullWidth
              multiline
              label={t('tasks.newComment')}
              value={text}
              onChange={(event) => setText(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 5000 } }}
            />
            <Button type="submit" loading={adding.isLoading}>
              {t('common.send')}
            </Button>
          </Box>
        )}
        <ErrorAlert error={error ?? adding.error ?? removing.error} />
      </Stack>
    </Section>
  );
}
