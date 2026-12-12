import type { ReactNode } from 'react';
import { useAuthStatusQuery } from '../api';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { useAppSelector } from '../hooks';
import { BootstrapPage } from './BootstrapPage';
import { LoginPage } from './LoginPage';

export function AuthGate({ children }: { children: ReactNode }) {
  const signedIn = useAppSelector((state) => state.auth.token !== null);
  const { data, error, refetch } = useAuthStatusQuery(undefined, {
    skip: signedIn,
    refetchOnMountOrArgChange: true,
  });

  if (signedIn) return children;
  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading />;
  return data.bootstrapped ? <LoginPage /> : <BootstrapPage />;
}
