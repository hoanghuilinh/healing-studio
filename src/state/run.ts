import { useState } from 'react';
import { whyFailed } from '@/lib/not-loaded';

/** Something that a button starts, that takes a moment and can fail, such as making a file: whether it is still at it, and what to say beside the button. */
export function useRun() {
  const [state, setState] = useState<{ busy?: boolean; says?: string }>({});
  const run = (what: () => Promise<void>, otherwise: string) => {
    setState({ busy: true });
    what().then(() => setState({}), (e) => setState({ says: whyFailed(e, otherwise) }));
  };
  return { ...state, run, say: (says: string) => setState({ says }) };
}
