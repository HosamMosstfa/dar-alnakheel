const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670]+/g;

/**
 * Tahmir: colour Arabic diacritics vermilion, as in classical manuscripts.
 *
 * Browsers shape a combining mark together with its base letter and paint
 * the whole cluster in the base letter's colour, so wrapping the mark in a
 * coloured span alone has no visible effect. Instead the text is painted
 * twice in perfect register: a vermilion layer with the marks, covered by
 * the same text without marks in the ink colour. The ink letters hide the
 * vermilion letters, leaving only the vermilion marks visible. Removing
 * zero-width marks does not change letter advances or joining.
 */
export function renderWithTahmir(text, enabled = true) {
  const content = String(text || "");
  if (!enabled || !content) return content;

  const withoutMarks = content.replace(ARABIC_DIACRITICS_REGEX, "");
  if (withoutMarks === content) return content;

  return (
    <span className="relative inline-block">
      <span className="text-[#C0392B]">{content}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
      >
        {withoutMarks}
      </span>
    </span>
  );
}
