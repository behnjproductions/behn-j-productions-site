const publicRoutes = new Set(['/services', '/systemes-ia', '/realisations', '/boutique', '/contact', '/a-propos']);

export default {
  async fetch(request, env) {
    if (!['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const privateRoute = path === '/admin' || path === '/galerie' || path.startsWith('/galerie/');
    if (publicRoutes.has(path) || privateRoute) {
      url.pathname = privateRoute ? '/galerie.html' : `${path}.html`;
      const response = await env.ASSETS.fetch(new Request(url, request));
      const headers = new Headers(response.headers);
      if (privateRoute) headers.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(request.method === 'HEAD' ? null : response.body, {status: response.status, headers});
    }
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || path.startsWith('/api/') || /\.[^/]+$/.test(path)) return response;
    url.pathname = '/404.html';
    url.search = '';
    const missing = await env.ASSETS.fetch(new Request(url, request));
    const headers = new Headers(missing.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(request.method === 'HEAD' ? null : missing.body, {status: 404, headers});
  },
};
