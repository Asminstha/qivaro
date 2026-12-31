import { renderToString } from "react-dom/server";
import { App } from "./app/App";
export { ROUTES, routeMeta } from "./app/routes";
export { FAQ } from "./app/content";
export { DETAILS } from "./app/details";
export const render = (path: string) => renderToString(<App initialPath={path} />);
