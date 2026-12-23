import { fileSlug } from '@/lib/save';

/** What a file is called: after what happens when somebody scans it. */
export const fileOf = (says: string, card: boolean) => `${fileSlug(says.replace(/^(Opens( an?| the)?( invitation to)?( your)?|Joins the|Saves|Starts an?|Puts|Shows|Calls)\s+| (as a contact|in the calendar|in Google Maps)$/g, ''), 'code').slice(0, 48).replace(/-$/, '')}-qr-${card ? 'card' : 'code'}`;
