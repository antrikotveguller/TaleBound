declare module 'jsdom' {
  export interface JSDOMConstructorOptions {
    url?: string;
    runScripts?: 'dangerously' | 'outside-only';
    pretendToBeVisual?: boolean;
    beforeParse?: (window: Window & Record<string, unknown>) => void;
  }

  export class JSDOM {
    constructor(html?: string, options?: JSDOMConstructorOptions);
    readonly window: Window &
      typeof globalThis & {
        close: () => void;
        [key: string]: unknown;
      };
  }
}
