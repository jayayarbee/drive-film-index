// ISO 639-1 codes -> full language names, scoped to what's realistic for a
// personal film library (extend as needed; unknown codes pass through raw).
export const LANGUAGE_NAMES = {
  en: 'English',
  ml: 'Malayalam',
  ja: 'Japanese',
  fr: 'French',
  hi: 'Hindi',
  ko: 'Korean',
  cn: 'Cantonese',
  zh: 'Mandarin',
  es: 'Spanish',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  bn: 'Bengali',
  mr: 'Marathi',
  pa: 'Punjabi',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ru: 'Russian',
  th: 'Thai',
  vi: 'Vietnamese',
  nl: 'Dutch',
  sv: 'Swedish',
  da: 'Danish',
  no: 'Norwegian',
  pl: 'Polish',
  tr: 'Turkish',
  ar: 'Arabic',
  he: 'Hebrew',
  id: 'Indonesian',
};

export function languageName(code) {
  if (!code) return null;
  return LANGUAGE_NAMES[code] || code.toUpperCase();
}
