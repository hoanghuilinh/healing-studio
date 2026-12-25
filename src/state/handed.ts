import { useEffect, useState } from 'react';
import { takeHandOff } from '@/lib/upload';

/** Takes the picture that another tool left for this one, when it opened it with ?from=<that tool>. */
export function useHanded(take: (file: File) => void) {
  const [sent] = useState(() => new URLSearchParams(location.search).has('from'));
  useEffect(() => { if (sent) void takeHandOff().then((file) => { if (file) take(file); }); }, [sent, take]);
}
