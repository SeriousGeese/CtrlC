import { describe, it, expect, vi, beforeEach } from 'vitest';

// Regression tests for the "popup list is one copy behind" bug: the popup
// must be able to force a capture and wait for it (captureNow), and every
// capture must notify the UI (onChange).

const clip = vi.hoisted(() => ({ text: '' }));
const db = vi.hoisted(() => ({
  insertClip: vi.fn(),
  touchClipByHash: vi.fn(),
  cleanExpiredClips: vi.fn(),
}));

vi.mock('electron', () => ({
  clipboard: {
    availableFormats: () => ['text/plain'],
    readText: () => clip.text,
    readHTML: () => '',
    readImage: () => null,
  },
}));
vi.mock('./db', () => db);
vi.mock('./config', () => ({ getClipsDir: () => '/nonexistent' }));

import { ClipboardCapture } from './clipboard';
import type { AppConfig } from '../shared/types';

const config = { historyDepth: 50, saveHtml: true, saveImages: true, retentionDays: 0 } as AppConfig;

beforeEach(() => {
  clip.text = '';
  db.insertClip.mockReset().mockResolvedValue(undefined);
  db.touchClipByHash.mockReset().mockResolvedValue(false);
});

describe('ClipboardCapture.captureNow', () => {
  it('stores the current clipboard before resolving and notifies the UI', async () => {
    const onChange = vi.fn();
    const capture = new ClipboardCapture(config, onChange);
    clip.text = 'fresh copy';

    await capture.captureNow();

    expect(db.insertClip).toHaveBeenCalledWith('fresh copy', 'text', 'text', undefined);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('notifies when re-copied content is bumped instead of inserted', async () => {
    db.touchClipByHash.mockResolvedValue(true);
    const onChange = vi.fn();
    const capture = new ClipboardCapture(config, onChange);
    clip.text = 'old clip copied again';

    await capture.captureNow();

    expect(db.insertClip).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does not notify when the clipboard is unchanged', async () => {
    const onChange = vi.fn();
    const capture = new ClipboardCapture(config, onChange);
    clip.text = 'same';

    await capture.captureNow();
    await capture.captureNow();

    expect(db.insertClip).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('waits for an in-flight capture of the same content to reach the DB', async () => {
    // A background poll has read the clipboard but its DB write is still
    // pending. captureNow() must not resolve until that write lands, or the
    // popup would load the list without the newest clip.
    let finishInsert!: () => void;
    db.insertClip.mockReturnValue(new Promise<void>((r) => { finishInsert = r; }));
    const capture = new ClipboardCapture(config);
    clip.text = 'racing';

    const background = capture.captureNow();
    let resolved = false;
    const beforeShow = capture.captureNow().then(() => { resolved = true; });

    await new Promise((r) => setTimeout(r, 20));
    expect(resolved).toBe(false);

    finishInsert();
    await Promise.all([background, beforeShow]);
    expect(resolved).toBe(true);
  });
});
