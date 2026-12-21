// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {triggerBlobDownload} from './download';

describe('triggerBlobDownload', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => 'blob:mock-download/1');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('triggers anchor download, removes the link, and revokes Object URL after the 5s grace window', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const blob = new Blob(['test-payload'], {type: 'application/zip'});

    triggerBlobDownload(blob, 'backup.zip');

    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a')).toBeNull();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(4999);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-download/1');
  });

  it('cleans up anchor element and schedules revoke even if click throws', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('Blocked click');
    });

    expect(() =>
      triggerBlobDownload(new Blob(['x'], {type: 'text/plain'}), 'x.txt', 200),
    ).toThrow('Blocked click');
    expect(document.querySelector('a')).toBeNull();

    vi.advanceTimersByTime(200);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-download/1');
  });
});
