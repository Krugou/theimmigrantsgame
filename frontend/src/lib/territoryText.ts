import en from '../locales/en/translation.json';
import fi from '../locales/fi/translation.json';

type TerritoryTexts = Record<string, { name: string; description: string }>;

/** Territory name in every supported language, for use in stored event texts. */
export const territoryNames = (id: string): { en: string; fi: string } => ({
  en: (en.territory as TerritoryTexts)[id]?.name ?? id,
  fi: (fi.territory as TerritoryTexts)[id]?.name ?? id,
});
