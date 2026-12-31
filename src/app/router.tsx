import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { BASE } from "./env";

export const normalize = (p: string) => {
  const path = BASE && p.startsWith(BASE) ? p.slice(BASE.length) : p;
  return path.replace(/index\.html$/, "").replace(/(.)\/+$/, "$1") || "/";
};
export const href = (path: string) => BASE + (path === "/" ? "/" : path.replace(/^([^?#]*?)\/?([?#].*)?$/, "$1/$2"));

export function navigate(path: string) {
  history.pushState(null, "", href(path));
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
  requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
}

export function usePath(initial: string) {
  const [path, setPath] = useState(initial);
  useEffect(() => {
    const update = () => setPath(normalize(location.pathname));
    addEventListener("popstate", update);
    return () => removeEventListener("popstate", update);
  }, []);
  return path;
}

export function Link({ to, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a {...rest} href={href(to)} onClick={click} />;
}
