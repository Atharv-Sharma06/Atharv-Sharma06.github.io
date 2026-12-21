/* Reports which of an article's parts is being read. Returns a stop function. */
export function spy(parts, root, tell) {
  const near = new Set();
  const watch = new IntersectionObserver(entries => {
    for (const e of entries) near[e.isIntersecting ? 'add' : 'delete'](e.target);
    const now = parts.find(p => near.has(p));
    if (now) tell(now.id);
  }, { root, rootMargin: '-18% 0px -60% 0px' });
  for (const p of parts) watch.observe(p);
  return () => watch.disconnect();
}
