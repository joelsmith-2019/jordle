import { classicWords } from './classic-words';

interface Dictionary {
    words: Set<string>;
    byLength: string[][];
}

export class Words {
    private loaded?: Promise<Dictionary>;
    private readonly common = new Set(classicWords);
    private deck: string[] = [];
    private lastClassic?: string;

    nextClassic(): string {
        if (!this.deck.length) {
            this.deck = [...classicWords];
            for (let i = this.deck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
            }
            const end = this.deck.length - 1;
            if (this.deck[end] === this.lastClassic) {
                [this.deck[0], this.deck[end]] = [this.deck[end], this.deck[0]];
            }
        }
        this.lastClassic = this.deck.pop()!;
        return this.lastClassic;
    }

    private async loadDictionary(): Promise<Dictionary> {
        const response = await fetch(new URL('dictionary/words.txt', document.baseURI));
        if (!response.ok) throw new Error('Dictionary unavailable');
        const text = await response.text();
        const words = new Set(text.toUpperCase().split(/\r?\n/).filter(word => /^[A-Z]{3,15}$/.test(word)));
        if (!words.size || text.trimStart().startsWith('<')) throw new Error('Invalid dictionary response');
        const byLength: string[][] = [];
        for (const word of words) (byLength[word.length] ??= []).push(word);
        return { words, byLength };
    }

    private dictionary(): Promise<Dictionary> {
        return this.loaded ??= this.loadDictionary().catch(error => {
            this.loaded = undefined;
            throw error;
        });
    }

    async accepts(word: string): Promise<boolean> {
        return this.common.has(word) || (await this.dictionary()).words.has(word);
    }

    async random(length: number): Promise<string> {
        const candidates = length === 5 ? classicWords : (await this.dictionary()).byLength[length];
        if (!candidates?.length) throw new Error('No words of this length');
        return candidates[Math.floor(Math.random() * candidates.length)];
    }
}

export const words = new Words();
