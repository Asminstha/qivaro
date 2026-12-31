import { hydrateRoot, createRoot } from "react-dom/client";
import { App } from "./app/App";
import { normalize } from "./app/router";
import { ROUTES } from "./app/routes";

const root = document.getElementById("root")!;
const path = normalize(location.pathname);
// Unknown URLs are served 404.html, which was rendered for a different path.
if (ROUTES.includes(path)) hydrateRoot(root, <App initialPath={path} />);
else createRoot(root).render(<App initialPath={path} />);
