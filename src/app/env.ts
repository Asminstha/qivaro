declare const __BASE__: string;
declare const __SITE_URL__: string;
/** Deployment base path without a trailing slash ("" at the domain root). */
export const BASE = typeof __BASE__ === "string" ? __BASE__ : "";
export const SITE_URL = typeof __SITE_URL__ === "string" ? __SITE_URL__ : "";
