export function publicResourceHref(href: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
  return `${import.meta.env.BASE_URL}${href.replace(/^\/+/, "")}`;
}
