/**
 * For what somebody types before the scripts of a finished page are there. React puts the text it knows back into a
 * <textarea> when it takes the page over, so every field keeps what was typed in it. useEarlyText in fields.ts reads it.
 *
 * The listener that does nothing is for WebKit. What waits for a picture to be ready can still wait there when words come in
 * without a key (a suggestion of the keyboard, dictation), and it runs after the first listener called. That was one to
 * `input`: React drew the page again before it had heard of the new words, and put the old ones back into the field.
 * This listener is called before the words go in.
 *
 * The keys of an input method (Japanese, Chinese, Korean, Vietnamese) are not for the page: Enter takes the word that is being
 * written. A field that took it for its own wrote its text anew in the middle of the word, and the search ran the first it had found.
 */
export const EARLY_SCRIPT = `addEventListener('input',function(e){e.target.early=e.target.value},true);addEventListener('beforeinput',function(){},true);addEventListener('keydown',function(e){if(e.keyCode===229)e.stopImmediatePropagation()},true)`;
