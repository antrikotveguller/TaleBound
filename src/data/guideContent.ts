import type {UiLanguageCode} from '../types/project';
import {GUIDE_SECTIONS_AZ} from './guide/az';
import {GUIDE_SECTIONS_EN} from './guide/en';
import {GUIDE_SECTIONS_ES} from './guide/es';
import {GUIDE_SECTIONS_FR} from './guide/fr';
import {GUIDE_SECTIONS_JA} from './guide/ja';
import {GUIDE_SECTIONS_RU} from './guide/ru';
import {GUIDE_SECTIONS_TR} from './guide/tr';
import type {GuideSection} from './guide/types';

export type {
  GuideCallout,
  GuideCalloutTone,
  GuideCard,
  GuideDiagramKind,
  GuideSection,
  GuideSectionId,
} from './guide/types';
export {GUIDE_SECTION_ORDER} from './guide/types';

export const GUIDE_CONTENT_BY_LANG: Readonly<Record<UiLanguageCode, GuideSection[]>> = {
  tr: GUIDE_SECTIONS_TR,
  az: GUIDE_SECTIONS_AZ,
  en: GUIDE_SECTIONS_EN,
  es: GUIDE_SECTIONS_ES,
  fr: GUIDE_SECTIONS_FR,
  ru: GUIDE_SECTIONS_RU,
  ja: GUIDE_SECTIONS_JA,
};

export function getGuideSections(lang: UiLanguageCode): GuideSection[] {
  return GUIDE_CONTENT_BY_LANG[lang] ?? GUIDE_CONTENT_BY_LANG.en;
}
