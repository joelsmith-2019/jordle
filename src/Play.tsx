import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Copy, Share2 } from 'lucide-react';
import { Board } from './Board';
import { dailyWord, decodePuzzle, encodePuzzle } from './game';
import type { Mode, Puzzle } from './game';
import { words } from './words';

const titles: Record<Mode, string> = { classic: 'Classic Unlimited', daily: 'Daily Jordle', byo: 'Build Your Own', custom: 'Custom Game' };

export function Play({ mode }: { mode: Mode }) {
    const { settings } = useParams();
    const navigate = useNavigate();
    const [puzzle, setPuzzle] = useState<Puzzle | null>(() => {
        if (settings) return decodePuzzle(settings);
        if (mode === 'daily') return { word: dailyWord(), attempts: 6 };
        if (mode === 'classic') return { word: words.nextClassic(), attempts: 6 };
        return null;
    });
    const [word, setWord] = useState('');
    const [length, setLength] = useState(5);
    const [attempts, setAttempts] = useState(6);
    const [error, setError] = useState('');
    const [link, setLink] = useState('');
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);
    const mounted = useRef(false);
    const pending = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    function clearFeedback() {
        setLink('');
        setError('');
        setCopied(false);
    }

    async function submit(action: 'start' | 'copy' | 'share') {
        if (pending.current) return;
        clearFeedback();
        if (mode === 'byo' && !/^[A-Z]{3,15}$/.test(word)) {
            setError('Enter a word with 3 to 15 letters from A to Z.');
            return;
        }
        pending.current = true;
        setBusy(true);
        try {
            if (action === 'start') {
                const solution = await words.random(length);
                if (mounted.current) setPuzzle({ word: solution, attempts });
                return;
            }
            const accepted = await words.accepts(word);
            if (!mounted.current) return;
            if (!accepted) {
                setError('Word not found in the dictionary.');
                return;
            }
            const url = new URL(document.baseURI);
            url.hash = '/byo/' + encodePuzzle({ word, attempts });
            setLink(url.href);
            try {
                if (action === 'share' && navigator.share) {
                    await navigator.share({ title: 'Jordle', text: 'Can you beat my Jordle?', url: url.href });
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(url.href);
                    if (mounted.current) setCopied(true);
                }
            } catch {
                // Keep the selectable link available when native sharing is dismissed.
            }
        } catch {
            if (mounted.current) setError('Couldn’t load the dictionary. Try again.');
        } finally {
            pending.current = false;
            if (mounted.current) setBusy(false);
        }
    }

    function replay() {
        if (mode === 'classic') {
            setPuzzle({ word: words.nextClassic(), attempts: 6 });
        } else if (mode === 'custom') {
            setPuzzle(null);
        } else {
            navigate('/');
        }
    }

    if (settings && !puzzle) return <main className="panel"><h1>Invalid puzzle link</h1><p>Ask the sender for the full link or choose another game.</p></main>;
    if (puzzle) return <main className="play">
        <header className="play-head"><h1>{titles[mode]}</h1>
            <p>You get {puzzle.attempts === 1 ? 'one guess' : `${puzzle.attempts} guesses`} to find the {puzzle.word.length}-letter word.</p></header>
        <Board key={puzzle.word} puzzle={puzzle} onReplay={replay} />
    </main>;

    const byo = mode === 'byo';
    return <main className="panel">
        <h1>{titles[mode]}</h1><p>{byo ? 'Choose a secret word and challenge a friend.' : 'Choose a word length and a guess limit.'}</p>
        <form onSubmit={event => { event.preventDefault(); void submit(byo ? 'copy' : 'start'); }}>
            <fieldset disabled={busy}>
                {byo ? <label>Secret word<input type="text" maxLength={15} value={word} autoComplete="off" spellCheck={false}
                    onChange={e => { setWord(e.target.value.toUpperCase()); clearFeedback(); }} /></label> :
                    <label>Word length <span className="range-value" aria-hidden="true">{length}</span><input type="range" min={3} max={15} value={length}
                        onChange={e => { setLength(e.target.valueAsNumber); clearFeedback(); }} /></label>}
                <label>Max attempts <span className="range-value" aria-hidden="true">{attempts}</span><input type="range" min={1} max={15} value={attempts}
                    onChange={e => { setAttempts(e.target.valueAsNumber); clearFeedback(); }} /></label>
                <div className="actions"><button className="primary" type="submit">{byo && (copied ? <Check size={16}/> : <Copy size={16}/>)}{byo ? 'Copy link' : 'Start game'}</button>
                    {byo && typeof navigator.share === 'function' && <button className="secondary" type="button" onClick={() => void submit('share')}><Share2 size={16}/>Share</button>}
                    <button className="quiet" type="button" onClick={() => { clearFeedback(); setWord(''); setLength(5); setAttempts(6); }}>Reset</button></div>
            </fieldset>
        </form>
        {busy && <p role="status">Loading…</p>}
        {error && <p role="alert">{error}</p>}
        {link && <div className="share-result"><label>Puzzle link<input type="text" readOnly value={link} onFocus={e => e.target.select()}/></label>
            {copied && <span role="status">Link copied to clipboard.</span>}</div>}
    </main>;
}
