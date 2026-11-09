import { renderToString } from "react-dom/server";
import { ROUTES, NOT_FOUND } from "./routes.jsx";
export function pages() { return [...Object.entries(ROUTES).filter(([, route]) => !route.noindex), ["/404", NOT_FOUND]].map(([path, route]) => ({path, title: route.title, description: route.description, noindex: route.noindex, html: renderToString(<route.component />)})); }
