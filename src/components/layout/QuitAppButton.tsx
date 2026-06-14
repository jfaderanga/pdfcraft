'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Power } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { withBasePath } from '@/lib/utils/path';

const SHUTDOWN_PORT = 9090;
const devQuitEnabled = process.env.NEXT_PUBLIC_DEV_QUIT === 'true';

async function checkQuitAvailable(): Promise<boolean> {
  const endpoints = [
    withBasePath('/__app/health/'),
    `http://127.0.0.1:${SHUTDOWN_PORT}/health`,
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (response.ok) {
        return true;
      }
    } catch {
      // Try the next endpoint
    }
  }

  return false;
}

export function QuitAppButton({ className }: { className?: string }) {
  const t = useTranslations('common.app');
  const [ready, setReady] = useState(devQuitEnabled);
  const [shuttingDown, setShuttingDown] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!devQuitEnabled) {
      return;
    }

    let cancelled = false;

    const poll = async () => {
      for (let attempt = 0; attempt < 60 && !cancelled; attempt += 1) {
        if (await checkQuitAvailable()) {
          if (!cancelled) {
            setReady(true);
            setError(null);
          }
          return;
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      if (!cancelled) {
        setError(t('quitUnavailable'));
      }
    };

    poll();

    return () => {
      cancelled = true;
    };
  }, [t]);

  const handleQuit = useCallback(async () => {
    if (stopped || shuttingDown) {
      return;
    }

    if (!window.confirm(t('quitConfirm'))) {
      return;
    }

    setShuttingDown(true);
    setError(null);

    const shutdownEndpoints = [
      withBasePath('/__app/shutdown/'),
      `http://127.0.0.1:${SHUTDOWN_PORT}/shutdown`,
    ];

    try {
      let succeeded = false;

      for (const endpoint of shutdownEndpoints) {
        try {
          const response = await fetch(endpoint, { method: 'POST' });
          if (response.ok) {
            succeeded = true;
            break;
          }
        } catch {
          // Try the next endpoint
        }
      }

      if (succeeded) {
        setStopped(true);
      } else {
        setShuttingDown(false);
        setError(t('quitFailed'));
      }
    } catch {
      setShuttingDown(false);
      setError(t('quitFailed'));
    }
  }, [shuttingDown, stopped, t]);

  if (!ready && !error) {
    return null;
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleQuit}
      disabled={shuttingDown || stopped || Boolean(error)}
      aria-label={stopped ? t('quitSuccess') : error ?? t('quit')}
      title={stopped ? t('quitSuccess') : error ?? t('quit')}
      className={`inline-flex items-center gap-1.5 border-[hsl(var(--color-border))] text-[hsl(var(--color-muted-foreground))] hover:text-[hsl(var(--color-foreground))] ${className ?? ''}`}
    >
      <Power className="h-4 w-4" aria-hidden="true" />
      <span className="text-xs font-medium">
        {stopped
          ? t('quitSuccess')
          : error
            ? error
            : shuttingDown
              ? t('quitting')
              : t('quit')}
      </span>
    </Button>
  );
}

export default QuitAppButton;
