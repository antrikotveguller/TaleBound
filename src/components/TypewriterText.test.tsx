// @vitest-environment jsdom
import {act, useCallback, useRef, useState} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {TypewriterText, TypewriterTextHandle} from './TypewriterText';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('TypewriterText render isolation', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
  });

  it('reveals characters progressively without re-rendering parent during intermediate ticks and supports completeNow()', () => {
    let parentRenders = 0;
    const typingStates: boolean[] = [];

    function Harness() {
      parentRenders += 1;
      const ref = useRef<TypewriterTextHandle | null>(null);
      const [isTyping, setIsTyping] = useState(false);

      const handleTypingChange = useCallback((next: boolean) => {
        typingStates.push(next);
        setIsTyping(next);
      }, []);

      return (
        <div>
          <p data-testid="dialogue">
            <TypewriterText
              ref={ref}
              text="Merhaba!"
              enabled
              active
              speedMs={25}
              soundId="none"
              runKey="scene-1"
              onTypingChange={handleTypingChange}
            />
          </p>
          <span data-testid="typing-state">{isTyping ? 'typing' : 'done'}</span>
          <button type="button" onClick={() => ref.current?.completeNow()}>
            Complete
          </button>
        </div>
      );
    }

    act(() => {
      root.render(<Harness />);
    });

    const dialogueEl = container.querySelector('[data-testid="dialogue"]')!;
    const stateEl = container.querySelector('[data-testid="typing-state"]')!;
    const completeBtn = container.querySelector('button')!;

    // Initial render + 1 parent state sync when typing begins
    const rendersAtTypingStart = parentRenders;
    expect(stateEl.textContent).toBe('typing');

    // Advance several characters (intermediate ticks must NOT re-render Harness)
    for (let step = 0; step < 5; step += 1) {
      act(() => {
        vi.advanceTimersByTime(35);
      });
    }

    expect(parentRenders).toBe(rendersAtTypingStart);
    expect(dialogueEl.textContent).toContain('Merha');
    expect(stateEl.textContent).toBe('typing');

    // Complete immediately via imperative ref
    act(() => {
      completeBtn.click();
    });

    expect(dialogueEl.textContent).toBe('Merhaba!');
    expect(stateEl.textContent).toBe('done');
    expect(typingStates).toEqual([true, false]);
  });
});
