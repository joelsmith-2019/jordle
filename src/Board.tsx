import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Check, Delete } from 'lucide-react';
import { scoreGuess } from './game';
import type { Mark, Puzzle } from './game';
import { words } from './words';

const keyRows = [[...'QWERTYUIOP'], [...'ASDFGHJKL'], ['Enter', ...'ZXCVBNM', 'Backspace']];
const rank: Record<Mark, number> = { 'invalid-letter': 1, 'contains-letter': 2, 'correct-letter': 3 };
const names: Record<Mark, string> = { 'invalid-letter': 'absent', 'contains-letter': 'present', 'correct-letter': 'correct' };
const flipDuration = 600;
const tileStagger = 350;
interface Guess { word: string; marks: Mark[]; visible: number }

function winReaction(guesses: number, attempts: number) {
    if (guesses === 1) return 'Wow, you might just be a genius...';
    if (guesses === 2) return 'That was impressive!';
    if (guesses === 3) return 'That was quite splendid!';
    if (guesses === attempts && guesses > 4) return 'That was close!';
    if (guesses <= 5) return 'Nice work!';
    return '';
}

export function Board({ puzzle, onReplay }: { puzzle: Puzzle; onReplay: () => void }) {
    const board = useRef<HTMLElement>(null);
    const [guesses, setGuesses] = useState<Guess[]>([]);
    const [draft, setDraft] = useState('');
    const [feedback, setFeedback] = useState('');
    const [checking, setChecking] = useState(false);
    const [showResult, setShowResult] = useState(false);
    const timers = useRef(new Set<number>());
    const input = useRef('');
    const pending = useRef(false);
    const mounted = useRef(false);
    const won = guesses.at(-1)?.word === puzzle.word;
    const finished = won || guesses.length >= puzzle.attempts;

    useEffect(() => {
        mounted.current = true;
        const activeTimers = timers.current;
        return () => {
            mounted.current = false;
            activeTimers.forEach(id => window.clearTimeout(id));
            activeTimers.clear();
        };
    }, []);

    function after(delay: number, action: () => void) {
        const id = window.setTimeout(() => {
            timers.current.delete(id);
            action();
        }, delay);
        timers.current.add(id);
    }

    function reveal(guess: string) {
        const row = guesses.length;
        const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const entry = { word: guess, marks: scoreGuess(guess, puzzle.word), visible: instant ? guess.length : 0 };
        setGuesses(previous => [...previous, entry]);
        if (!instant) {
            for (let col = 0; col < guess.length; col++) {
                after(col * tileStagger + flipDuration / 2, () => {
                    setGuesses(previous => previous.map((item, i) => i === row ? { ...item, visible: col + 1 } : item));
                });
            }
        }
        if (guess === puzzle.word || row + 1 === puzzle.attempts) {
            if (instant) setShowResult(true);
            else after(guess.length * tileStagger + 1000, () => setShowResult(true));
        }
    }

    function write(value: string) {
        input.current = value;
        setDraft(value);
    }

    async function press(key: string) {
        if (finished || pending.current) return;
        setFeedback('');
        const guess = input.current;
        if (key === 'Backspace') {
            write(guess.slice(0, -1));
        } else if (/^[a-z]$/i.test(key)) {
            if (guess.length < puzzle.word.length) write(guess + key.toUpperCase());
        } else if (key === 'Enter') {
            if (guess.length !== puzzle.word.length) {
                setFeedback('The word is too short!');
                return;
            }
            pending.current = true;
            setChecking(true);
            try {
                const accepted = guess === puzzle.word || await words.accepts(guess);
                if (!mounted.current) return;
                if (accepted) {
                    reveal(guess);
                    write('');
                } else {
                    setFeedback('That is not a word, silly goose!');
                }
            } catch {
                if (mounted.current) setFeedback('Couldn’t load the dictionary. Submit again to retry.');
            } finally {
                pending.current = false;
                if (mounted.current) setChecking(false);
            }
        }
    }

    const onKey = useEffectEvent((event: KeyboardEvent) => {
        const { key, target } = event;
        if (finished || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
        if (key !== 'Backspace' && key !== 'Enter' && !/^[a-z]$/i.test(key)) return;
        if (document.querySelector('dialog[open]')) return;
        if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return;
        if (target instanceof Element && target.closest('button, a')) {
            if (key === 'Enter') return;
            // Once typing starts, Enter belongs to the guess instead of the previously focused control.
            board.current?.focus({ preventScroll: true });
        }
        event.preventDefault();
        void press(key);
    });

    useEffect(() => {
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const keyMarks = new Map<string, Mark>();
    for (const guess of guesses) {
        [...guess.word.slice(0, guess.visible)].forEach((letter, i) => {
            const previous = keyMarks.get(letter);
            if (!previous || rank[guess.marks[i]] > rank[previous]) keyMarks.set(letter, guess.marks[i]);
        });
    }
    const last = guesses.at(-1);

    return <section ref={board} tabIndex={-1} className="board" aria-label="Game board">
        <div className="grid" style={{
            '--length': puzzle.word.length,
            '--flip-time': flipDuration + 'ms',
            '--loss-delay': puzzle.word.length * tileStagger + 900 + 'ms',
        } as CSSProperties}>
            {Array.from({ length: puzzle.attempts }, (_, row) => {
                const entry = guesses[row];
                const current = row === guesses.length;
                let rowState = '';
                if (entry?.word === puzzle.word) rowState = ' winning-row';
                else if (entry && row === puzzle.attempts - 1) rowState = ' losing-row';
                else if (current && feedback) rowState = ' invalid-row';
                return <div className={'guess-row' + rowState} key={row} aria-label={'Guess ' + (row + 1)}>
                    {Array.from({ length: puzzle.word.length }, (_, col) => {
                        const letter = entry ? entry.word[col] : current ? draft[col] : '';
                        const mark = entry && col < entry.visible ? entry.marks[col] : undefined;
                        const state = entry ? ' revealed ' + (mark || 'unscored') : letter ? ' entered' : current && col === draft.length ? ' active-tile' : '';
                        const timing = { '--delay': col * tileStagger + 'ms', '--hop-delay': puzzle.word.length * tileStagger + col * 150 + 'ms' };
                        return <span key={col} className={'tile' + state} style={timing as CSSProperties}>
                            <span>{letter}</span>{mark && <span className="sr-only"> {names[mark]}</span>}
                        </span>;
                    })}
                </div>;
            })}
        </div>
        <div className="feedback" role="status" aria-live="polite">
            {feedback || (checking ? 'Checking…' : '')}
            {showResult && (won ? <>
                <strong>You won with {guesses.length} {guesses.length === 1 ? 'guess' : 'guesses'}!</strong>
                <span>{winReaction(guesses.length, puzzle.attempts)}</span>
            </> : <><strong>You lost!</strong><span>The word was {puzzle.word}.</span></>)}
            {!feedback && !finished && last && last.visible === last.word.length && <span className="sr-only">{[...last.word].map((l, i) => l + ' ' + names[last.marks[i]]).join(', ')}</span>}
        </div>
        {showResult && <button className="primary replay" type="button" onClick={onReplay}>Play again</button>}
        <div className="keyboard" role="group" aria-label="On-screen keyboard" onPointerDown={event => {
            event.preventDefault();
            board.current?.focus({ preventScroll: true });
        }}>
            {keyRows.map((row, r) => <div className="key-row" key={r}>{row.map(key => {
                const submit = key === 'Enter';
                const erase = key === 'Backspace';
                return <button key={key} type="button" className={'key ' + (submit ? 'submit-key' : erase ? 'erase-key' : keyMarks.get(key) || '')}
                    disabled={finished || checking} aria-label={submit ? 'Submit guess' : key} title={submit ? 'Submit guess (Enter)' : undefined}
                    onClick={() => void press(key)}>
                    {submit ? <><Check aria-hidden="true" size={16}/><span>Submit</span></> : erase ? <Delete aria-hidden="true" size={19}/> :
                        <span key={keyMarks.get(key) || 'unused'} className={keyMarks.has(key) ? 'key-reveal' : undefined}>{key}</span>}
                </button>;
            })}</div>)}
        </div>
    </section>;
}
