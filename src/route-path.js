// Generated HTML files remain valid entry points after the client starts.
export function resolveRoutePath(pathname, routes) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/index.html') return '/';
  if (path.endsWith('.html')) {
    const clean = path.slice(0, -5);
    if (routes[clean] && !routes[clean].noindex) return clean;
  }
  return path;
}
