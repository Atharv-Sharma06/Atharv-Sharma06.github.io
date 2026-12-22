/* Reports which of an article's parts is being read: the last one that has passed a line below the bar.
   The line is so low that the part before has left the window by then. Nothing is reported before the first.
   Returns a stop function. */
const LINE = 180, REST = 80; // a part that has been asked for comes to rest 88 pixels down

export function spy(parts, box, tell) {
  const scroller = box || document.documentElement, target = box || window;
  let queued = 0, now = null, asked = location.hash.slice(1);
  const read = () => {
    queued = 0;
    const edge = box ? box.getBoundingClientRect().top : 0, below = (p, line) => p.getBoundingClientRect().top > edge + line;
    let at = parts.findLast(p => !below(p, LINE));
    // The last parts can be too short to get that far up. At the end of the page it's the one that was asked for, or else the last.
    if (scroller.scrollTop > 0 && scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 2) at = parts.find(p => p.id === asked && below(p, REST)) || parts.at(-1);
    if (at !== now) tell((now = at)?.id);
  };
  const request = () => { queued ||= requestAnimationFrame(read); };
  const ask = e => { const link = e.target.closest?.('.rail a'); if (link) { asked = link.hash.slice(1); request(); } };
  const forget = () => { asked = ''; };
  const heard = [[target, 'scroll', request], [window, 'resize', request], [document, 'click', ask], [target, 'wheel', forget], [target, 'touchmove', forget]];
  for (const [on, type, f] of heard) on.addEventListener(type, f, { passive: true });
  read();
  return () => { cancelAnimationFrame(queued); for (const [on, type, f] of heard) on.removeEventListener(type, f); };
}
