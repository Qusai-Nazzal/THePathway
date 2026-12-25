export const FALLBACK_HEADER_NAVIGATION = [
  { label: "Home", url: "/", location: "header", open_in_new_tab: false },
  { label: "About", url: "/about", location: "header", open_in_new_tab: false },
  { label: "Services", url: "/services", location: "header", open_in_new_tab: false },
  { label: "Insights", url: "/insights", location: "header", open_in_new_tab: false },
  { label: "Contact", url: "/contact", location: "header", open_in_new_tab: false },
];

export const FALLBACK_FOOTER_NAVIGATION = FALLBACK_HEADER_NAVIGATION.map((item) => ({
  ...item,
  location: "footer",
}));
