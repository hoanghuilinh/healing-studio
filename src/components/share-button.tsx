'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { canShareFiles, shareFiles, type Made } from '@/lib/share-files';
import { btn } from '@/lib/ui';
import { Icon } from './icon';

/**
 * Phones and tablets: hands what the tool makes to the device's share sheet. `make` gives the files, or
 * null when it has said what is missing. An icon in the bar at the bottom; with children, a button with words.
 */
export function ShareButton({ label, make, disabled, children }: { label: string; make: () => Promise<Made[] | null>; disabled?: boolean; children?: ReactNode }) {
  const [can] = useState(canShareFiles);
  const [busy, setBusy] = useState(false);
  if (!can) return null;
  const share = async () => {
    setBusy(true);
    try {
      const made = await make();
      if (made) await shareFiles(made);
    } catch (e) {
      toast(whyFailed(e, 'There is nothing to share: the file could not be made. Try a smaller size.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <button className={children ? btn : `${btn} w-11 justify-center px-0 max-[20rem]:w-9`} onClick={share} {...off(disabled || busy)} aria-label={label}>
      <Icon name="share" />{children}
    </button>
  );
}
