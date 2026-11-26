'use client';

import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { usePWAInstall } from './usePWAInstall';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { t } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [iosOpen, setIosOpen] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'default'}
        onClick={install}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{t.common.installApp}</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          type="button"
          variant="outline"
          size={compact ? 'sm' : 'default'}
          onClick={() => setIosOpen(true)}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{t.common.installApp}</span>
        </Button>
        <Dialog open={iosOpen} onOpenChange={setIosOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.common.iosInstallTitle}</DialogTitle>
              <DialogDescription>
                {t.profile.notificationsPrefs.iosPushNote}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-sm text-[var(--text)] leading-relaxed">
              <p>{t.common.iosInstallStep1}</p>
              <p>{t.common.iosInstallStep2}</p>
            </div>
            <div className="mt-5 flex justify-end">
              <Button type="button" onClick={() => setIosOpen(false)}>
                {t.common.close}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return null;
}
