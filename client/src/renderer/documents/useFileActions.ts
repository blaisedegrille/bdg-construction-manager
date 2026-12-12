import { useState } from 'react';
import { apiUrl } from '../api';
import { useAppSelector } from '../hooks';

/** Fetches files outside RTK Query, whose cache should not hold binary content. */
export function useFileActions() {
  const token = useAppSelector((state) => state.auth.token);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);

  const run = async (path: string, handle: (blob: Blob) => Promise<void> | void) => {
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch(`${apiUrl}/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        throw { status: 'FETCH_ERROR' };
      });
      if (!response.ok) {
        throw { status: response.status, data: await response.json().catch(() => null) };
      }
      await handle(await response.blob());
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    /** Electron asks where to save the file. */
    save: (path: string, filename: string) =>
      run(path, (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        // The download reads the URL after this handler returns.
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }),
    open: (path: string, filename: string) =>
      run(path, async (blob) => {
        const opened = await window.bdg?.openDocument(filename, await blob.arrayBuffer());
        if (!opened) throw { data: { code: 'CANNOT_OPEN' } };
      }),
  };
}
