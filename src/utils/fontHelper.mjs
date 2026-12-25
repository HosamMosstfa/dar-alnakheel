import { FONTS } from "../data/catalog.mjs";

export const CALLIGRAPHY_FONTS = FONTS.map((f) => ({
  id: f.id,
  className: f.className,
  fontFamily: f.fontFamily,
  labelAr: f.name,
  labelEn: f.latinName,
}));

export function resolveCalligraphyFont(input) {
  if (!input) return CALLIGRAPHY_FONTS[0];
  const val = String(input).trim().toLowerCase();
  const found = CALLIGRAPHY_FONTS.find(
    (f) =>
      f.id.toLowerCase() === val ||
      f.className.toLowerCase() === val ||
      f.labelAr.toLowerCase().includes(val) ||
      f.labelEn.toLowerCase().includes(val),
  );
  return found || CALLIGRAPHY_FONTS[0];
}
