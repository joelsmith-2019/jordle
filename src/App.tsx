import { useRef } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowRight, CalendarDays, CircleHelp, Infinity as InfinityIcon, Link2, SlidersHorizontal, X } from 'lucide-react';
import { Play } from './Play';

const modes = [
    { path: '/classic', name: 'Classic Unlimited', text: 'Five letters. Six guesses. Play as many rounds as you like.', icon: InfinityIcon },
    { path: '/custom', name: 'Custom Game', text: 'Set your word length and choose how many guesses you get.', icon: SlidersHorizontal },
    { path: '/byo', name: 'Build Your Own', text: 'Pick a secret word and send the puzzle to a friend.', icon: Link2 },
];

function Home() {
    const date = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
    return <main className="home shell">
        <section className="daily-feature">
            <div className="feature-copy">
                <div className="date"><CalendarDays size={16} />{date}</div>
                <h1>Daily Jordle</h1>
                <p>One five-letter word. Six guesses.<br />A new puzzle every day.</p>
                <Link className="primary" to="/daily">Play <ArrowRight size={17} /></Link>
            </div>
            <div className="tile-art" aria-hidden="true">
                {['S', 'L', 'A', 'T', 'E', 'C', 'R', 'A', 'N', 'E', '', '', '', '', ''].map((letter, i) =>
                    <span key={i} className={['', '', 'hit', '', 'near', 'near', '', 'hit', 'hit', 'near'][i] || ''}>{letter}</span>)}
            </div>
        </section>
        <section className="other-modes">
            <h2>More ways to play</h2>
            <div className="mode-grid">{modes.map(({ path, name, text, icon: Icon }) =>
                <Link key={path} to={path} className="mode-card">
                    <div className="card-icons"><Icon size={26} /><ArrowRight size={17} /></div>
                    <h3>{name}</h3><p>{text}</p>
                </Link>)}</div>
        </section>
    </main>;
}

const examples = [
    { word: 'APPLE', marks: ['correct-letter', '', '', '', ''],
        clue: <>The green <strong>A</strong> is right where it belongs. Keep it in the first spot.</> },
    { word: 'GROUP', marks: ['', '', 'contains-letter', '', ''],
        clue: <>The yellow <strong>O</strong> is in the word. Try it somewhere other than the third spot.</> },
    { word: 'SCORE', marks: ['', '', '', '', 'invalid-letter'],
        clue: <>The gray <strong>E</strong> tells you this word has no E.</> },
    { word: 'GREAT', marks: ['contains-letter', 'invalid-letter', 'correct-letter', 'contains-letter', 'invalid-letter'],
        clue: <>For this guess, keep <strong>E</strong> in the middle, move <strong>G</strong> and <strong>A</strong>, and leave out <strong>R</strong> and <strong>T</strong>.</> },
    { word: 'SOUPS', marks: ['contains-letter', 'invalid-letter', 'invalid-letter', 'invalid-letter', 'contains-letter'],
        clue: <>Both <strong>S</strong> tiles are yellow, so the hidden word has at least two S’s. If one were yellow and the other gray, there would be just one.</> },
];

export function App() {
    const help = useRef<HTMLDialogElement>(null);
    const { pathname } = useLocation();
    return <>
        <header className="topbar"><nav className="shell" aria-label="Main navigation">
            <Link to="/" className="brand" aria-label="Jordle home"><img className="brand-mark" src={import.meta.env.BASE_URL + 'favicon.svg'} alt="" width="20" height="20" />Jordle</Link>
            <button type="button" className="help-toggle" onClick={() => help.current?.showModal()}><CircleHelp size={17}/>How to play</button>
        </nav></header>
        <Routes>
            <Route path="/" element={<Home />} />
            {(['daily', 'classic', 'custom', 'byo'] as const).map(mode =>
                <Route key={mode} path={'/' + mode} element={<Play key={pathname} mode={mode} />} />)}
            <Route path="/byo/:settings" element={<Play key={pathname} mode="byo" />} />
            <Route path="*" element={<main className="panel shell"><h1>Page not found</h1><p>Select Jordle above to choose a game.</p></main>} />
        </Routes>
        <dialog ref={help} className="help-dialog" aria-labelledby="help-title">
            <div className="dialog-head"><h2 id="help-title">How to play</h2>
                <button type="button" className="icon-button" aria-label="Close help" onClick={() => help.current?.close()}><X size={20}/></button></div>
            <p>Find the hidden word before you run out of guesses. Daily and Classic give you six tries to find a five-letter word. For a custom or shared puzzle, check the word length and guess limit above the board.</p>
            <p>Type a dictionary word of the right length, or tap the on-screen keys. Press Enter or choose <strong>Submit</strong> to see your clues. Use those clues on your next guess. Good luck!</p>
            <h3>Reading the tiles</h3>
            <ul>{examples.map(({ word, marks, clue }) => <li key={word}>
                <div className="example-word" aria-hidden="true">{[...word].map((letter, index) =>
                    <span key={index} className={'sample ' + marks[index]}>{letter}</span>)}</div>
                <p><span className="sr-only">{word}. </span>{clue}</p>
            </li>)}</ul>
            <a href="https://github.com/joelsmith-2019/jordle" target="_blank" rel="noopener noreferrer">Designed and Developed by Joel Smith</a>
        </dialog>
    </>;
}
