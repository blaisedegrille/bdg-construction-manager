import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import {
  type CostEntry,
  type CostEntryForm,
  type CostEntryInput,
  costCategories,
  costEntrySchema,
  costTypes,
  type Project,
} from '@bdg/contracts';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { useContractorsQuery } from '../contractors/contractorsApi';
import { formatMoney, today } from '../format';
import { useTasksQuery } from '../planning/planningApi';
import { useCostsQuery, useSaveCostMutation } from './costsApi';

interface Props {
  project: Project;
  entry?: CostEntry;
  /** Preselected task for a new entry. */
  taskId?: string;
  onClose: () => void;
}

export function CostDialog({ project, entry, taskId, onClose }: Props) {
  const { t } = useTranslation();
  const { data: tasks = [] } = useTasksQuery(project.id);
  const { data: contractors = [] } = useContractorsQuery();
  const { data: costs = [] } = useCostsQuery(project.id);
  const [save, { isLoading, error }] = useSaveCostMutation();
  const { control, handleSubmit } = useForm<CostEntryForm, unknown, CostEntryInput>({
    resolver: zodResolver(costEntrySchema),
    defaultValues: entry ?? {
      type: 'PAYMENT',
      category: 'MATERIAL',
      name: '',
      date: today(),
      taskId: taskId ?? '',
    },
  });
  const type = useWatch({ control, name: 'type' });
  const commitments = costs.filter((cost) => cost.type === 'COMMITMENT');
  const none = { value: '', label: t('common.none') };

  const submit = handleSubmit(async (input) => {
    const { data } = await save({ projectId: project.id, id: entry?.id, input });
    if (data) onClose();
  });

  return (
    <FormDialog
      title={t(entry ? 'costs.edit' : 'costs.new')}
      maxWidth="md"
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="name" label={t('costs.name')} autoFocus />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="type"
          label={t('costs.type')}
          hint={t(`costs.typeHints.${type}`)}
          options={costTypes.map((value) => ({ value, label: t(`costs.types.${value}`) }))}
        />
        <FormField
          control={control}
          name="category"
          label={t('costs.category')}
          options={costCategories.map((value) => ({ value, label: t(`costs.categories.${value}`) }))}
        />
      </Stack>
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="amount"
          label={t('costs.amount')}
          type="number"
          suffix="Ft"
        />
        <FormField control={control} name="date" label={t('costs.date')} type="date" />
      </Stack>
      {type === 'PAYMENT' && commitments.length > 0 && (
        <FormField
          control={control}
          name="commitmentId"
          label={t('costs.commitment')}
          options={[
            none,
            ...commitments.map((cost) => ({
              value: cost.id,
              label: t('costs.commitmentOption', {
                name: cost.name,
                amount: formatMoney(Math.max(0, cost.amount - cost.settled), project.currency),
              }),
            })),
          ]}
        />
      )}
      <FormField
        control={control}
        name="taskId"
        label={t('costs.task')}
        options={[none, ...tasks.map(({ id, title }) => ({ value: id, label: title }))]}
      />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="contractorId"
          label={t('costs.contractor')}
          options={[
            none,
            ...contractors
              .filter(({ active, id }) => active || id === entry?.contractorId)
              .map(({ id, name }) => ({ value: id, label: name })),
          ]}
        />
        <FormField control={control} name="vendor" label={t('costs.vendor')} />
      </Stack>
      <FormField control={control} name="note" label={t('costs.note')} type="multiline" />
    </FormDialog>
  );
}
