import { toast, type ExternalToast } from 'sonner';

/**
 * A message with a button. Sonner keeps its last hundred messages, and what a button does can hold a whole tool with the
 * pictures of that moment, or a video just made: it is let go together with the message.
 */
export function toastWith(words: string, label: string, act: () => void, duration?: number) {
  let own: (() => void) | undefined = act;
  const gone = () => { own = undefined; };
  const how: ExternalToast = { duration, action: { label, onClick: () => { own?.(); gone(); } }, onAutoClose: gone, onDismiss: gone };
  toast(words, how);
}
