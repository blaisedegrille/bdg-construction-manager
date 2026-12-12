import { zodResolver } from '@hookform/resolvers/zod';
import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import {
  type Contractor,
  type ContractorForm,
  type ContractorInput,
  contractorSchema,
} from '@bdg/contracts';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../components/ErrorAlert';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { useContractorsQuery, useSaveContractorMutation } from './contractorsApi';

function ContractorDialog({ contractor, onClose }: { contractor?: Contractor; onClose: () => void }) {
  const { t } = useTranslation();
  const [save, { isLoading, error }] = useSaveContractorMutation();
  const { control, handleSubmit } = useForm<ContractorForm, unknown, ContractorInput>({
    resolver: zodResolver(contractorSchema),
    defaultValues: contractor ?? { name: '', active: true },
  });
  const submit = handleSubmit(async (input) => {
    const { data } = await save({ id: contractor?.id, input });
    if (data) onClose();
  });

  return (
    <FormDialog
      title={t(contractor ? 'contractors.edit' : 'contractors.new')}
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="name" label={t('contractors.name')} autoFocus />
      <FormField control={control} name="trade" label={t('contractors.trade')} />
      <FormField control={control} name="phone" label={t('contractors.phone')} />
      <FormField control={control} name="email" label={t('contractors.email')} />
      <FormField control={control} name="note" label={t('contractors.note')} type="multiline" />
      {contractor && (
        <Controller
          control={control}
          name="active"
          render={({ field: { value, onChange } }) => (
            <FormControlLabel
              control={<Switch checked={value} onChange={onChange} />}
              label={t('contractors.active')}
            />
          )}
        />
      )}
    </FormDialog>
  );
}

export function ContractorsPage() {
  const { t } = useTranslation();
  const { data: contractors, error, refetch } = useContractorsQuery();
  const [editing, setEditing] = useState<Contractor | 'new' | null>(null);

  return (
    <>
      <PageHeader
        title={t('nav.contractors')}
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
            {t('contractors.new')}
          </Button>
        }
      />
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {!contractors && !error && <Loading />}
      {contractors?.length === 0 && <Alert severity="info">{t('contractors.empty')}</Alert>}
      {!!contractors?.length && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('contractors.name')}</TableCell>
                <TableCell>{t('contractors.trade')}</TableCell>
                <TableCell>{t('contractors.phone')}</TableCell>
                <TableCell>{t('contractors.email')}</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {contractors.map((contractor) => (
                <TableRow key={contractor.id}>
                  <TableCell>
                    {contractor.name}{' '}
                    {!contractor.active && <Chip size="small" label={t('contractors.inactive')} />}
                  </TableCell>
                  <TableCell>{contractor.trade ?? '–'}</TableCell>
                  <TableCell>{contractor.phone ?? '–'}</TableCell>
                  <TableCell>{contractor.email ?? '–'}</TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => setEditing(contractor)}>
                      {t('common.edit')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editing && (
        <ContractorDialog
          contractor={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
