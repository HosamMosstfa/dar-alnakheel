const ARABIC_DIACRITICS_REGEX = /([\u064B-\u065F\u0670]+)/g;

export function renderWithTahmir(text, enabled = true) {
  const content = String(text || "");
  if (!enabled || !content) return content;

  const parts = content.split(ARABIC_DIACRITICS_REGEX);
  return parts.map((part, index) => {
    if (ARABIC_DIACRITICS_REGEX.test(part)) {
      ARABIC_DIACRITICS_REGEX.lastIndex = 0;
      return (
        <span key={index} className="text-[#9E2A2B]">
          {part}
        </span>
      );
    }
    return part;
  });
}
