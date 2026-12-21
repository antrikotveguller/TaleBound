const INTERACTIVE_TARGET_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="option"]',
  '[role="listbox"]',
  '[role="menuitem"]',
  '[role="combobox"]',
  '[role="switch"]',
  '[role="tab"]',
  '[contenteditable="true"]',
].join(', ');

const ARROW_BLOCKED_SELECTOR = [
  'input',
  'select',
  'textarea',
  '[role="listbox"]',
  '[role="combobox"]',
  '[role="slider"]',
  '[contenteditable="true"]',
].join(', ');

export function isInteractiveKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).closest !== 'function') {
    return false;
  }
  const el = target as HTMLElement;
  if (el.isContentEditable) return true;
  return Boolean(el.closest(INTERACTIVE_TARGET_SELECTOR));
}

export function isArrowNavigationBlockedTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).closest !== 'function') {
    return false;
  }
  const el = target as HTMLElement;
  if (el.isContentEditable) return true;
  return Boolean(el.closest(ARROW_BLOCKED_SELECTOR));
}
