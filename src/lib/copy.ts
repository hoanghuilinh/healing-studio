import { toast } from 'sonner';

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('Copy failed. Your browser blocked the clipboard.');
  }
}
