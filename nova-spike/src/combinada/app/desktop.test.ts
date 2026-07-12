import { describe, expect, it, vi } from 'vitest';
import { copyText, loadMotionPreference, saveMotionPreference } from './desktop';

describe('desktop-safe browser ports', () => {
  it('copies through the system clipboard when available', async () => {
    const writeText = vi.fn(async () => undefined);
    const fallback = vi.fn(() => true);

    await expect(copyText('COM-SEED', { writeText }, fallback)).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('COM-SEED');
    expect(fallback).not.toHaveBeenCalled();
  });

  it('uses the semantic fallback when clipboard permission fails', async () => {
    const writeText = vi.fn(async () => { throw new Error('denied'); });
    const fallback = vi.fn(() => true);

    await expect(copyText('COM-FALLBACK', { writeText }, fallback)).resolves.toBe(true);
    expect(fallback).toHaveBeenCalledWith('COM-FALLBACK');
  });

  it('persists reduced motion without overriding the system default when unset', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };

    expect(loadMotionPreference(true, storage)).toBe(true);
    saveMotionPreference(false, storage);
    expect(loadMotionPreference(true, storage)).toBe(false);
    saveMotionPreference(true, storage);
    expect(loadMotionPreference(false, storage)).toBe(true);
  });
});
