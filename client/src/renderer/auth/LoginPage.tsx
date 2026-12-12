import { zodResolver } from '@hookform/resolvers/zod';
import TextField from '@mui/material/TextField';
import { type LoginInput, loginSchema } from '@bdg/contracts';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLoginMutation } from '../api';
import { useAppDispatch } from '../hooks';
import { AuthCard } from './AuthCard';
import { signedIn } from './authSlice';

export function LoginPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [login, { error, isLoading }] = useLoginMutation();
  const { register, handleSubmit, formState } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (input) => {
    const { data } = await login(input);
    if (data) dispatch(signedIn(data.token));
  });

  return (
    <AuthCard
      title={t('app.title')}
      submitLabel={t('auth.signIn')}
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
    >
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="username"
        autoFocus
        error={!!formState.errors.email}
        helperText={formState.errors.email?.message}
        {...register('email')}
      />
      <TextField
        label={t('auth.password')}
        type="password"
        autoComplete="current-password"
        error={!!formState.errors.password}
        helperText={formState.errors.password?.message}
        {...register('password')}
      />
    </AuthCard>
  );
}
