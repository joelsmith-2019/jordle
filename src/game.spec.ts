import { describe, expect, it } from 'vitest';
import { dailyWord, decodePuzzle, encodePuzzle, scoreGuess } from './game';
import { dailyWords } from './daily-words';

describe('guess scoring', () => {
    it('reserves exact matches before allocating misplaced copies', () => {
        expect(scoreGuess('ALLEY', 'APPLE')).toEqual([
            'correct-letter', 'contains-letter', 'invalid-letter', 'contains-letter', 'invalid-letter',
        ]);
        expect(scoreGuess('LLAMA', 'SMALL')).toEqual([
            'contains-letter', 'contains-letter', 'correct-letter', 'contains-letter', 'invalid-letter',
        ]);
    });
});

describe('daily puzzles', () => {
    it('follows the original rotation, including the first day and wraparound', () => {
        expect(dailyWord(new Date(2023, 3, 20))).toBe('FRONT');
        expect(dailyWord(new Date(2023, 3, 21))).toBe('SOUTH');
        expect(dailyWord(new Date(2023, 3, 20 + dailyWords.length))).toBe('FRONT');
    });
    it('changes at local midnight across a daylight-saving transition', () => {
        const days = (Date.UTC(2023, 10, 6) - Date.UTC(2023, 3, 20)) / 86_400_000;
        for (const hour of [0, 12, 23]) {
            expect(dailyWord(new Date(2023, 10, 6, hour))).toBe(dailyWords[days % dailyWords.length].toUpperCase());
        }
    });
    it('has only five-letter solutions', () => expect(dailyWords.every(word => /^[a-z]{5}$/i.test(word))).toBe(true));
});

describe('shared puzzles', () => {
    it('round-trips a URL-safe share code and accepts legacy padded links', () => {
        const puzzle = { word: 'PEACH', attempts: 3 };
        const code = encodePuzzle(puzzle);
        expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(decodePuzzle(code)).toEqual(puzzle);
        const legacy = btoa(JSON.stringify({ customWord: 'peach', wordLength: '5', maxAttempts: '3' }));
        expect(decodePuzzle(legacy)).toEqual(puzzle);
    });
    it('rejects invalid, oversized or out-of-bounds data without throwing', () => {
        for (const code of ['!', btoa('null'), 'a'.repeat(513)]) expect(decodePuzzle(code)).toBeNull();
        for (const [word, attempts] of [['ab', 1], ['a/b', 2], ['apple', 0], ['apple', 16], ['apple', 1.5], ['apple', true]]) {
            expect(decodePuzzle(btoa(JSON.stringify({ customWord: word, maxAttempts: attempts })))).toBeNull();
        }
    });
});
