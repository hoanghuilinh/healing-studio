/**
 * Lets the page paint and answer between two parts of a long work. Browsers run the timers of a tab that is not in front
 * once a second, and later once a minute; messages keep coming. So what was started goes on while the person is somewhere else.
 */
export const breathe = () => new Promise<void>((on) => {
  if (!document.hidden) { setTimeout(on); return; }
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); on(); };
  port2.postMessage(0);
});
