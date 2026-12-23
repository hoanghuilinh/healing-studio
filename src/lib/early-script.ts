/**
 * For what somebody types before the scripts of a finished page are there. React puts the text it knows back into a
 * <textarea> when it takes the page over, so every field keeps what was typed in it. useEarlyText in fields.ts reads it.
 */
export const EARLY_SCRIPT = `addEventListener('input',function(e){e.target.early=e.target.value},true)`;
