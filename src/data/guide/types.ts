import type {WizardStep} from '../../types/project';

export type GuideSectionId =
  | 'about'
  | 'getting-started'
  | 'visual-design'
  | 'main-menu'
  | 'scene-editor'
  | 'branching'
  | 'media'
  | 'save-system'
  | 'preview-test'
  | 'export'
  | 'pwa'
  | 'troubleshooting'
  | 'best-practices';

export type GuideCalloutTone = 'info' | 'tip' | 'warning';

export type GuideDiagramKind =
  | 'workflow'
  | 'coords'
  | 'branching'
  | 'save-slots'
  | 'export-modes'
  | 'pwa-layers';

export interface GuideCallout {
  tone: GuideCalloutTone;
  title?: string;
  text: string;
}

export interface GuideCard {
  id: string;
  title: string;
  summary: string;
  paragraphs?: string[];
  steps?: string[];
  bullets?: string[];
  callouts?: GuideCallout[];
  exampleLabel?: string;
  exampleText?: string;
  code?: string;
  targetStep?: WizardStep;
}

export interface GuideSection {
  id: GuideSectionId;
  number: string;
  shortTitle: string;
  title: string;
  intro: string;
  targetStep?: WizardStep;
  diagram?: GuideDiagramKind;
  diagramCaption?: string;
  cards: GuideCard[];
}

export const GUIDE_SECTION_ORDER: readonly GuideSectionId[] = [
  'about',
  'getting-started',
  'visual-design',
  'main-menu',
  'scene-editor',
  'branching',
  'media',
  'save-system',
  'preview-test',
  'export',
  'pwa',
  'troubleshooting',
  'best-practices',
] as const;
