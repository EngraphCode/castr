/**
 * A place in a text that moves on one character at a time, for the grammars that read one.
 */

/** A run of decimal digits: how many, and the number they make. */
export interface Digits {
  readonly count: number;
  readonly value: bigint;
}

const DIGIT_ZERO = 48;

export class Cursor {
  readonly #text: string;
  #at: number;

  constructor(text: string, at = 0) {
    this.#text = text;
    this.#at = at;
  }

  get at(): number {
    return this.#at;
  }

  get ended(): boolean {
    return this.#at >= this.#text.length;
  }

  /** Moves past the next character where it is one of these, and says which it was. */
  take(...characters: readonly string[]): string | undefined {
    const next = this.#text[this.#at];
    if (next === undefined || !characters.includes(next)) {
      return undefined;
    }
    this.#at += 1;
    return next;
  }

  /** Moves past one character, whichever it is, and gives it. */
  next(): string | undefined {
    const character = this.#text[this.#at];
    this.#at += character === undefined ? 0 : 1;
    return character;
  }

  /** Moves to the next of these characters, or the end, and gives what it passed. */
  until(...characters: readonly string[]): string {
    let passed = '';
    while (!this.ended) {
      const character = this.#text.charAt(this.#at);
      if (characters.includes(character)) {
        break;
      }
      passed += character;
      this.#at += 1;
    }
    return passed;
  }

  /** Moves past the digits that come next, carrying on from the digits before them. */
  digits(before = 0n): Digits {
    const start = this.#at;
    let value = before;
    for (;;) {
      const digit = this.#text.charCodeAt(this.#at) - DIGIT_ZERO;
      if (!(digit >= 0 && digit <= 9)) {
        return { count: this.#at - start, value };
      }
      value = value * 10n + BigInt(digit);
      this.#at += 1;
    }
  }
}
