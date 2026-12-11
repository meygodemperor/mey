import "./scrollbar.css";

/**
 * MeyScrollbar — mount once in the app shell. Renders a hidden marker;
 * the stylesheet only applies while the marker exists
 * (`html:has([data-mey-scrollbar-marker])`), so merely importing the
 * root barrel does not restyle every scrollbar in the app, and there is
 * no post-hydration flash (the marker server-renders with the shell).
 */
export function MeyScrollbar() {
  return <span data-mey-scrollbar-marker hidden aria-hidden="true" />;
}
