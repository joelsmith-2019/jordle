import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import wordListPath from 'word-list';

const output = new URL('../public/dictionary/', import.meta.url);
await mkdir(output, { recursive: true });
await Promise.all([
    copyFile(wordListPath, new URL('words.txt', output)),
    copyFile(join(dirname(wordListPath), 'license'), new URL('license', output)),
]);
