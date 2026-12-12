import DeleteIcon from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import type { ChecklistItem, Task } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { Section } from '../components/Section';
import { useSaveTaskMutation } from './planningApi';

interface Props {
  projectId: string;
  task: Task;
  editable: boolean;
}

export function Checklist({ projectId, task, editable }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [save, { isLoading, error }] = useSaveTaskMutation();
  const items = task.checklist;
  const update = (checklist: ChecklistItem[]) =>
    save({ projectId, id: task.id, input: { ...task, checklist } });

  const add = async () => {
    const { data } = await update([...items, { text: text.trim(), done: false }]);
    if (data) setText('');
  };

  return (
    <Section title={t('tasks.checklist')}>
      {items.map((item, index) => (
        <Stack key={index} direction="row" sx={{ alignItems: 'center' }}>
          <FormControlLabel
            sx={{ flexGrow: 1 }}
            disabled={!editable || isLoading}
            label={item.text}
            control={
              <Checkbox
                checked={item.done}
                onChange={(_, done) =>
                  void update(items.map((other, i) => (i === index ? { ...other, done } : other)))
                }
              />
            }
          />
          {editable && (
            <IconButton
              size="small"
              disabled={isLoading}
              aria-label={t('tasks.removeItem', { text: item.text })}
              onClick={() => void update(items.filter((_, i) => i !== index))}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          )}
        </Stack>
      ))}
      {items.length === 0 && !editable && '–'}
      {editable && (
        <Box
          component="form"
          sx={{ display: 'flex', gap: 1, mt: 1 }}
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim()) void add();
          }}
        >
          <TextField
            size="small"
            fullWidth
            label={t('tasks.checklistItem')}
            value={text}
            onChange={(event) => setText(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
          <Button type="submit" loading={isLoading}>
            {t('common.add')}
          </Button>
        </Box>
      )}
      <ErrorAlert error={error} />
    </Section>
  );
}
