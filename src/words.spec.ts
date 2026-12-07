import { afterEach, describe, expect, it, vi } from 'vitest';
import { Words } from './words';
import { classicWords } from './classic-words';
import { dailyWords } from './daily-words';

afterEach(() => vi.unstubAllGlobals());

describe('word selection and validation', () => {
    it('starts classic games and recognizes daily words without a request', async () => {
        const request = vi.fn();
        vi.stubGlobal('fetch', request);
        const words = new Words();
        const word = words.nextClassic();
        expect(word).toMatch(/^[A-Z]{5}$/);
        expect(await words.accepts(word)).toBe(true);
        expect(request).not.toHaveBeenCalled();
    });

    it('extends the daily list with distinct five-letter answers and deals each Classic word once per cycle', () => {
        const words = new Words();
        const original = new Set(dailyWords.map(word => word.toUpperCase()));
        expect(classicWords.length).toBeGreaterThan(original.size);
        expect(classicWords.every(word => /^[A-Z]{5}$/.test(word))).toBe(true);
        const first = Array.from({ length: classicWords.length }, () => words.nextClassic());
        expect(new Set(first)).toEqual(new Set(classicWords));
        expect(words.nextClassic()).not.toBe(first.at(-1));
    });

    it('shares a single local dictionary request and selects the requested length', async () => {
        const request = vi.fn().mockResolvedValue({ ok: true, text: async () => 'cat\ntask\n' });
        vi.stubGlobal('fetch', request);
        const words = new Words();
        expect(await Promise.all([words.accepts('CAT'), words.random(4), words.accepts('ZZZ')])).toEqual([true, 'TASK', false]);
        expect(request).toHaveBeenCalledTimes(1);
        expect(String(request.mock.calls[0][0])).toBe(new URL('dictionary/words.txt', document.baseURI).href);
    });

    it('lets a player retry after a failed download', async () => {
        const request = vi.fn().mockResolvedValueOnce({ ok: false })
            .mockResolvedValueOnce({ ok: true, text: async () => 'apple\ncat' });
        vi.stubGlobal('fetch', request);
        const words = new Words();
        await expect(words.random(3)).rejects.toThrow();
        expect(await words.random(3)).toBe('CAT');
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('rejects a hosting fallback page and retries the dictionary on the next guess', async () => {
        vi.stubGlobal('fetch', vi.fn()
            .mockResolvedValueOnce({ ok: true, text: async () => '<html>\ncat\n</html>' })
            .mockResolvedValueOnce({ ok: true, text: async () => 'cat\n' }));
        const words = new Words();
        await expect(words.accepts('CAT')).rejects.toThrow('Invalid dictionary response');
        expect(await words.accepts('CAT')).toBe(true);
    });
});
