import { dailyWords } from './daily-words';

export type Mark = 'invalid-letter' | 'contains-letter' | 'correct-letter';
export type Mode = 'daily' | 'classic' | 'custom' | 'byo';
export interface Puzzle { word: string; attempts: number }

export function dailyWord(date = new Date()): string {
    const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const elapsed = (day - Date.UTC(2023, 3, 20)) / 86_400_000;
    const index = ((elapsed % dailyWords.length) + dailyWords.length) % dailyWords.length;
    return dailyWords[index].toUpperCase();
}

export function scoreGuess(guess: string, word: string): Mark[] {
    const marks: Mark[] = Array(word.length).fill('invalid-letter');
    const remaining = new Map<string, number>();
    for (let i = 0; i < word.length; i++) {
        if (guess[i] === word[i]) marks[i] = 'correct-letter';
        else remaining.set(word[i], (remaining.get(word[i]) ?? 0) + 1);
    }
    for (let i = 0; i < guess.length; i++) {
        const count = remaining.get(guess[i]) ?? 0;
        if (marks[i] !== 'correct-letter' && count > 0) {
            marks[i] = 'contains-letter';
            remaining.set(guess[i], count - 1);
        }
    }
    return marks;
}

export function encodePuzzle(puzzle: Puzzle): string {
    const data = { customWord: puzzle.word, wordLength: puzzle.word.length, maxAttempts: puzzle.attempts };
    return btoa(JSON.stringify(data)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function decodePuzzle(code: string): Puzzle | null {
    if (code.length > 512) return null;
    try {
        const data = JSON.parse(atob(code.replaceAll('-', '+').replaceAll('_', '/')));
        if (!data || typeof data.customWord !== 'string' || !/^[a-z]{3,15}$/i.test(data.customWord)) return null;
        // The original sliders serialized their numeric values as strings.
        if (typeof data.maxAttempts !== 'number' && typeof data.maxAttempts !== 'string') return null;
        const attempts = Number(data.maxAttempts);
        if (!Number.isInteger(attempts) || attempts < 1 || attempts > 15) return null;
        return { word: data.customWord.toUpperCase(), attempts };
    } catch {
        return null;
    }
}
