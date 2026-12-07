import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { words } from './words';

beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })));
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

function visit(path: string) {
    return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}
function key(key: string) { fireEvent.keyDown(document.body, { key }); }
function type(word: string) { for (const letter of word) key(letter); }
function legacy(word: string, attempts: number) {
    return '/byo/' + encodeURIComponent(btoa(JSON.stringify({ customWord: word, wordLength: String(word.length), maxAttempts: String(attempts) })));
}
function board() { return screen.getByRole('region', { name: 'Game board' }); }
function start() { fireEvent.click(screen.getByRole('button', { name: 'Start game' })); }

describe('Jordle in React', () => {
    it('opens the daily board from the game picker', () => {
        visit('/');
        fireEvent.click(screen.getByRole('link', { name: 'Play' }));
        expect(board().querySelectorAll('.tile')).toHaveLength(30);
    });

    it('submits a typed guess after help returns focus to its button', () => {
        visit(legacy('APPLE', 6));
        const help = screen.getByRole('button', { name: 'How to play' });
        help.focus();
        for (const letter of 'APPLE') fireEvent.keyDown(document.activeElement!, { key: letter });
        fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
        expect(screen.getByText('You won with 1 guess!')).toBeTruthy();
    });

    it('accepts a guess from the on-screen Submit button and starts a fresh Classic round', async () => {
        const select = vi.spyOn(words, 'nextClassic').mockReturnValueOnce('APPLE').mockReturnValueOnce('CRANE');
        visit('/classic');
        for (const letter of 'APPLE') fireEvent.click(screen.getByRole('button', { name: letter }));
        fireEvent.click(screen.getByRole('button', { name: 'Submit guess' }));
        expect(await screen.findByText('You won with 1 guess!')).toBeTruthy();
        expect(screen.getByText('Wow, you might just be a genius...')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
        expect(board().querySelectorAll('.revealed')).toHaveLength(0);
        expect(select).toHaveBeenCalledTimes(2);
    });

    it('handles invalid words, short guesses and a dictionary retry without using a guess', async () => {
        vi.spyOn(words, 'accepts').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        visit(legacy('APPLE', 2));
        type('Z'); key('Enter');
        expect(screen.getByText('The word is too short!')).toBeTruthy();
        key('Backspace'); type('ALLEY'); key('Enter');
        expect(await screen.findByText(/load the dictionary/)).toBeTruthy();
        key('Enter');
        expect(await screen.findByText('That is not a word, silly goose!')).toBeTruthy();
        expect(board().querySelectorAll('.revealed')).toHaveLength(0);
        key('Enter');
        await screen.findByText(/A correct, L present/);
        expect(board().querySelectorAll('.revealed')).toHaveLength(5);
        expect(screen.getByRole('button', { name: 'L' }).classList.contains('contains-letter')).toBe(true);
    });

    it('counts simultaneous submissions once and reveals the answer on the last attempt', async () => {
        let resolve!: (ok: boolean) => void;
        const accepts = vi.spyOn(words, 'accepts').mockImplementation(() => new Promise(done => { resolve = done; }));
        visit(legacy('APPLE', 1));
        type('ALLEY'); key('Enter'); key('Enter');
        expect(accepts).toHaveBeenCalledTimes(1);
        await act(async () => resolve(true));
        expect(screen.getByText('The word was APPLE.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
        expect(screen.getByRole('link', { name: 'Play' })).toBeTruthy();
    });

    it('starts a 15-letter custom game and restores the selected settings after replay', async () => {
        vi.spyOn(words, 'random').mockResolvedValue('COUNTERBALANCED');
        visit('/custom');
        fireEvent.change(screen.getByRole('slider', { name: /Word length/ }), { target: { value: '15' } });
        fireEvent.change(screen.getByRole('slider', { name: /Max attempts/ }), { target: { value: '1' } });
        start();
        await screen.findByRole('region', { name: 'Game board' });
        expect(board().querySelectorAll('.tile')).toHaveLength(15);
        type('COUNTERBALANCED'); key('Enter');
        fireEvent.click(await screen.findByRole('button', { name: 'Play again' }));
        expect((screen.getByRole('slider', { name: /Word length/ }) as HTMLInputElement).value).toBe('15');
    });

    it('validates a challenge and produces a playable link without clipboard access', async () => {
        visit('/byo');
        const field = screen.getByLabelText('Secret word');
        fireEvent.change(field, { target: { value: 'xx' } });
        fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
        expect(screen.getByRole('alert').textContent).toContain('3 to 15');
        fireEvent.change(field, { target: { value: 'apple' } });
        fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
        const link = new URL((await screen.findByLabelText('Puzzle link') as HTMLInputElement).value);
        cleanup();
        visit(link.hash.slice(1));
        expect(within(board()).getByRole('button', { name: 'Submit guess' })).toBeTruthy();
    });

    it('offers a route home from a broken challenge link', () => {
        visit('/byo/broken');
        expect(screen.getByRole('heading', { name: 'Invalid puzzle link' })).toBeTruthy();
        fireEvent.click(screen.getByRole('link', { name: 'Jordle home' }));
        expect(screen.getByRole('link', { name: 'Play' })).toBeTruthy();
    });

    it('reveals each key halfway through its tile flip and waits for the winning reaction', () => {
        vi.stubGlobal('matchMedia', () => ({ matches: false }));
        vi.useFakeTimers();
        visit(legacy('CRANE', 6));
        type('CRANE'); key('Enter');
        const scoredTiles = () => board().querySelectorAll('.tile.correct-letter').length;
        const keyboardMark = (letter: string) => screen.getByRole('button', { name: letter }).classList.contains('correct-letter');
        act(() => vi.advanceTimersByTime(299));
        expect(scoredTiles()).toBe(0);
        expect(keyboardMark('C')).toBe(false);
        act(() => vi.advanceTimersByTime(1));
        expect(scoredTiles()).toBe(1);
        expect(keyboardMark('C')).toBe(true);
        expect(keyboardMark('R')).toBe(false);
        act(() => vi.advanceTimersByTime(350));
        expect(scoredTiles()).toBe(2);
        expect(keyboardMark('R')).toBe(true);
        act(() => vi.advanceTimersByTime(2099));
        expect(scoredTiles()).toBe(5);
        expect(screen.queryByText('Wow, you might just be a genius...')).toBeNull();
        act(() => vi.advanceTimersByTime(1));
        expect(screen.getByText('Wow, you might just be a genius...')).toBeTruthy();
    });

    it.each([
        [2, 6, 'That was impressive!'],
        [3, 6, 'That was quite splendid!'],
        [4, 6, 'Nice work!'],
        [5, 6, 'Nice work!'],
        [6, 6, 'That was close!'],
    ] as const)('uses the original reaction for a win on guess %i of %i', async (count, attempts, reaction) => {
        visit(legacy('CRANE', attempts));
        for (let i = 1; i < count; i++) {
            type('APPLE');
            await act(async () => key('Enter'));
        }
        type('CRANE'); key('Enter');
        expect(screen.getByText(reaction)).toBeTruthy();
    });
});
