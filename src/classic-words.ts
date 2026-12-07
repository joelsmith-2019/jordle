import { dailyWords } from './daily-words';

// Classic can grow without changing the date assigned to a daily puzzle.
const additions = [
    'acorn', 'aroma', 'badge', 'banjo', 'basil', 'birch', 'bloom', 'blush', 'brine', 'broom',
    'bunny', 'canoe', 'cello', 'chess', 'cider', 'cocoa', 'comet', 'coral', 'crane', 'crumb',
    'denim', 'donut', 'easel', 'flint', 'foggy', 'frost', 'fudge', 'gecko', 'glint', 'gnome',
    'grape', 'guava', 'hazel', 'heron', 'husky', 'igloo', 'kayak', 'koala', 'lemur', 'lilac',
    'mango', 'maple', 'mocha', 'moose', 'mural', 'nacho', 'ocean', 'otter', 'panda', 'peach',
    'pecan', 'pixel', 'pizza', 'prism', 'quilt', 'raven', 'rhino', 'robin', 'salsa', 'sloth',
];

export const classicWords = [...new Set([...dailyWords, ...additions].map(word => word.toUpperCase()))];
