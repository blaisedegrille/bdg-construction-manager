import { zodResolver } from '@hookform/resolvers/zod';
import TextField from '@mui/material/TextField';
import { type BootstrapInput, bootstrapSchema } from '@bdg/contracts';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useBootstrapMutation } from '../api';
import { useAppDispatch } from '../hooks';
import { AuthCard } from './AuthCard';
import { signedIn } from './authSlice';

export function BootstrapPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [bootstrap, { error, isLoading }] = useBootstrapMutation();
  const { register, handleSubmit, formState } = useForm<BootstrapInput>({
    resolver: zodResolver(bootstrapSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });
  const { errors } = formState;

  const submit = handleSubmit(async (input) => {
    const { data } = await bootstrap(input);
    if (data) dispatch(signedIn(data.token));
  });

  return (
    <AuthCard
      title={t('auth.bootstrapTitle')}
      description={t('auth.bootstrapBody')}
      submitLabel={t('auth.bootstrapSubmit')}
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
    >
      <TextField
        label={t('auth.displayName')}
        autoComplete="name"
        autoFocus
        error={!!errors.displayName}
        helperText={errors.displayName?.message}
        {...register('displayName')}
      />
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="username"
        error={!!errors.email}
        helperText={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label={t('auth.password')}
        type="password"
        autoComplete="new-password"
        error={!!errors.password}
        helperText={errors.password?.message ?? t('auth.passwordHint')}
        {...register('password')}
      />
    </AuthCard>
  );
}
