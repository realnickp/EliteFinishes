/**
 * Pages that show the GoHighLevel text widget.
 *
 * A2P registration rule: a page that embeds the widget must have no other form
 * that collects a phone number. So this is an allow list of pages with no lead
 * form, quiz or Alex chatbot. Before adding a page here, check it has none.
 * Pages with forms (contact, quote, city pages, each service page, ad landing
 * pages) must stay off the list.
 */
const EXACT_PATHS = [
  "/",
  "/about",
  "/services",
  "/areas",
  "/blog",
  "/gallery",
  "/financing",
  "/privacy-policy",
  "/terms",
];

export function isGhlWidgetPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return EXACT_PATHS.includes(path) || path.startsWith("/blog/");
}
