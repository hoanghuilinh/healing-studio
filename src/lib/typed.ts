// What people type and paste, on whatever keyboard.

/**
 * The letter a shortcut was pressed with: on a Russian, Greek, Arabic or Hebrew keyboard Ctrl+Z comes as "я",
 * "ζ", "ئ" or "ז". Its key code names the key all the same. Firefox has none where no Latin keyboard is set up
 * beside that one; then the place of the key has to do.
 */
export const letterOf = ({ key, keyCode, code }: Pick<KeyboardEvent, 'key' | 'keyCode' | 'code'>) =>
  (/^[a-z]$/i.test(key) ? key : keyCode > 64 && keyCode < 91 ? String.fromCharCode(keyCode) : code.replace('Key', '')).toLowerCase();

/** In Unicode the ten digits of a script stand in a row, from 0 to 9. */
const digit = (d: string) => { const at = d.codePointAt(0)!; let n = 0; while (/\p{Nd}/u.test(String.fromCodePoint(at - n - 1))) n++; return String(n % 10); };

/**
 * A number, a color or a phone number in the signs a program reads: "１６．５" and "＃ＦＦ００００" from a Japanese
 * keyboard, "١٦٫٥" from an Arabic one, "۱۶" from a Persian, "१६" from a Hindi. What cannot be seen goes: a number
 * copied out of a list of contacts often has marks of direction round it.
 */
export const inLatin = (text: string) => (/[^ -~]/.test(text)
  ? text.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\p{Nd}/gu, digit).replace(/[٫。]/g, '.').replace(/[٬、]/g, ',').replace(/[−ー]/g, '-') : text);
