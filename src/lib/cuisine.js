export const CUISINE_PRESETS = [
  { value: 'Indonesian', code: 'IDN', country: 'Indonesia', flagCode: 'id' },
  { value: 'French', code: 'FRA', country: 'France', flagCode: 'fr' },
  { value: 'Italian', code: 'ITA', country: 'Italy', flagCode: 'it' },
  { value: 'Japanese', code: 'JPN', country: 'Japan', flagCode: 'jp' },
  { value: 'Chinese', code: 'CHN', country: 'China', flagCode: 'cn' },
  { value: 'Korean', code: 'KOR', country: 'Korea', flagCode: 'kr' },
  { value: 'Thai', code: 'THA', country: 'Thailand', flagCode: 'th' },
  { value: 'Vietnamese', code: 'VNM', country: 'Vietnam', flagCode: 'vn' },
  { value: 'Malaysian', code: 'MYS', country: 'Malaysia', flagCode: 'my' },
  { value: 'Indian', code: 'IND', country: 'India', flagCode: 'in' },
  { value: 'Spanish', code: 'ESP', country: 'Spain', flagCode: 'es' },
  { value: 'Mexican', code: 'MEX', country: 'Mexico', flagCode: 'mx' },
  { value: 'American', code: 'USA', country: 'United States', flagCode: 'us' },
  { value: 'British', code: 'GBR', country: 'United Kingdom', flagCode: 'gb' },
  { value: 'European', code: 'EUR', country: 'Europe', flagCode: 'eu' },
];

const CUISINE_ALIASES = {
  indonesia: 'id',
  indonesian: 'id',
  nusantara: 'id',
  france: 'fr',
  french: 'fr',
  italy: 'it',
  italian: 'it',
  japan: 'jp',
  japanese: 'jp',
  'japanese fusion': 'jp',
  china: 'cn',
  chinese: 'cn',
  korea: 'kr',
  korean: 'kr',
  thailand: 'th',
  thai: 'th',
  vietnam: 'vn',
  vietnamese: 'vn',
  malaysia: 'my',
  malaysian: 'my',
  india: 'in',
  indian: 'in',
  spain: 'es',
  spanish: 'es',
  mexico: 'mx',
  mexican: 'mx',
  usa: 'us',
  american: 'us',
  western: 'us',
  uk: 'gb',
  british: 'gb',
  europe: 'eu',
  european: 'eu',
  'modern european': 'eu',
};

const PRESET_BY_FLAG = Object.fromEntries(
  CUISINE_PRESETS.map((preset) => [preset.flagCode, preset])
);

export function getCuisineMeta(cuisine) {
  if (!cuisine || !String(cuisine).trim()) return null;
  const label = String(cuisine).trim();
  const normalized = label.toLowerCase();

  let flagCode = CUISINE_ALIASES[normalized] || null;
  if (!flagCode) {
    const matchedPreset = CUISINE_PRESETS.find((preset) =>
      normalized.includes(preset.value.toLowerCase())
    );
    if (matchedPreset) {
      flagCode = matchedPreset.flagCode;
    }
  }

  if (!flagCode) {
    return { label, code: null, country: label, flagUrl: null };
  }

  const preset = PRESET_BY_FLAG[flagCode];
  return {
    label,
    code: preset.code,
    country: preset.country,
    flagUrl: `https://flagicons.lipis.dev/flags/4x3/${flagCode}.svg`,
  };
}
