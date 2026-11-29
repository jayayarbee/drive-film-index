// Maps a language name to a broad family for color grouping on /languages.
// Extend this list as new languages show up in the library — anything not
// listed falls into 'Other' rather than breaking.

const FAMILIES = {
  Indian: ['Malayalam', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Marathi', 'Punjabi'],
  'East Asian': ['Japanese', 'Korean', 'Cantonese', 'Mandarin', 'Chinese', 'Thai', 'Vietnamese'],
  European: [
    'English',
    'French',
    'Spanish',
    'German',
    'Italian',
    'Portuguese',
    'Russian',
    'Polish',
    'Swedish',
    'Danish',
    'Norwegian',
    'Dutch',
  ],
};

const FAMILY_COLORS = {
  Indian: '#d4a25a',
  'East Asian': '#7ac4a0',
  European: '#7ba3d4',
  Other: '#a07ac4',
};

export { FAMILY_COLORS };

export function languageFamily(language) {
  for (const [family, list] of Object.entries(FAMILIES)) {
    if (list.includes(language)) return family;
  }
  return 'Other';
}

export function languageFamilyColor(language) {
  return FAMILY_COLORS[languageFamily(language)];
}

export function seriesLanguages(episodes) {
  return [...new Set(episodes.map((episode) => episode.language?.trim()).filter(Boolean))].sort();
}
