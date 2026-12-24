/** An iPhone or iPad. An iPad says it is a Mac, one with a touch screen. */
export const isIos = () => typeof navigator !== 'undefined' && (/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
