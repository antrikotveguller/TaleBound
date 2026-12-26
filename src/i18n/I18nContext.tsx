import {createContext, ReactNode, useContext, useEffect, useMemo, useState} from 'react';
import {
  getLanguageDirection,
  getLanguageScriptHint,
  TextDirection,
  WritingScriptCode,
} from '../utils/gameLanguages';
import {UiLanguageCode} from '../types/project';
import {resolveCoreUiFallback} from './languageDetection';
import {
  ensureLocaleLoaded,
  isLocaleLoaded,
  resolveTranslationWithTrace,
  translate,
  TranslationTraceResult,
} from './runtime';

export function applyDocumentLanguageAttributes(
  lang: UiLanguageCode,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): {readonly lang: string; readonly dir: TextDirection; readonly script: WritingScriptCode} {
  const clean = resolveCoreUiFallback(lang);
  const dir = getLanguageDirection(clean);
  const script = getLanguageScriptHint(clean);
  if (doc) {
    doc.documentElement.lang = clean;
    doc.documentElement.dir = dir;
    if (doc.body) {
      doc.body.dir = dir;
    }
  }
  return {lang: clean, dir, script};
}

interface I18nContextValue {
  lang: UiLanguageCode;
  direction: TextDirection;
  script: WritingScriptCode;
  setLang: (lang: UiLanguageCode) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  resolveWithTrace: (
    key: string,
    params?: Record<string, string | number>,
  ) => TranslationTraceResult;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'tr',
  direction: 'ltr',
  script: 'Latn',
  setLang: () => {},
  t: (key, params) => translate('tr', key, params),
  resolveWithTrace: (key, params) => resolveTranslationWithTrace('tr', key, params),
});

export function I18nProvider({
  lang,
  onChangeLang,
  children,
}: {
  lang: UiLanguageCode;
  onChangeLang: (lang: UiLanguageCode) => void;
  children: ReactNode;
}) {
  const effectiveLang = resolveCoreUiFallback(lang);
  const direction = getLanguageDirection(effectiveLang);
  const script = getLanguageScriptHint(effectiveLang);
  const [dictVersion, setDictVersion] = useState(0);

  useEffect(() => {
    if (isLocaleLoaded(effectiveLang)) return;
    let cancelled = false;
    void ensureLocaleLoaded(effectiveLang).then((loaded) => {
      if (!cancelled && loaded) {
        setDictVersion((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [effectiveLang]);

  const value = useMemo<I18nContextValue>(
    () => {
      void dictVersion;
      return {
        lang: effectiveLang,
        direction,
        script,
        setLang: onChangeLang,
        t: (key, params) => translate(effectiveLang, key, params),
        resolveWithTrace: (key, params) => resolveTranslationWithTrace(effectiveLang, key, params),
      };
    },
    [effectiveLang, direction, script, onChangeLang, dictVersion],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
