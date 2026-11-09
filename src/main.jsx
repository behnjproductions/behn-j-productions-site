import { createRoot } from "react-dom/client";
import { ROUTES, SITE, NOT_FOUND } from "./routes.jsx";
import { resolveRoutePath } from "./route-path.js";
import "./styles.css";
import "./cinema-fonts.css";
import "./boutique.css";

const path = resolveRoutePath(window.location.pathname, ROUTES);
// Les galeries client vivent sous /galerie/<client> : une adresse par collection.
const routeKey = path.startsWith("/galerie/") ? "/galerie" : path;
const route = ROUTES[routeKey] || NOT_FOUND;

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

document.title = route.title;
setMeta('meta[name="description"]', "content", route.description);
setMeta('meta[property="og:title"]', "content", route.title);
setMeta('meta[property="og:description"]', "content", route.description);
setMeta('meta[property="og:url"]', "content", SITE + (path === "/" ? "" : path));
setMeta('meta[name="twitter:title"]', "content", route.title);
setMeta('meta[name="twitter:description"]', "content", route.description);

if (route.noindex) {
  const robots = document.head.querySelector('meta[name="robots"]') || document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex, nofollow";
  document.head.appendChild(robots);
}

let canonical = document.head.querySelector('link[rel="canonical"]');
if (!canonical) {
  canonical = document.createElement("link");
  canonical.rel = "canonical";
  document.head.appendChild(canonical);
}
canonical.href = SITE + (path === "/" ? "/" : path);

createRoot(document.getElementById("root")).render(<route.component />);
