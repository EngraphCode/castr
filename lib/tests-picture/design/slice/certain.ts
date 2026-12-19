/**
 * Answers to questions that rest on each other, each yes only where it is certain.
 *
 * A question may lead back to itself, as a shape that holds itself does. An answer found
 * on the way round would hold only for where the round began, so none is kept from there:
 * every question begins at no, and is decided again when one it rested on turns to yes. A
 * yes never turns back, so this ends, and whatever is no at the end has no proof. Nothing
 * here recurses, so no chain of questions is too long.
 */

/**
 * Decides one question, given the answer so far of any other. More that are yes may only
 * ever make it yes.
 */
export interface Question {
  readonly decide: (isYes: (other: Question) => boolean) => boolean;
}

interface Answer {
  yes: boolean;
  /** Those that rested on this while it was no. */
  readonly askers: Set<Question>;
}

export class Answers {
  readonly #known = new Map<Question, Answer>();

  /** The answer, kept for whenever this or any question it led to is asked again. */
  isYes(question: Question): boolean {
    const known = this.#known.get(question);
    if (known !== undefined) {
      return known.yes;
    }
    const due: Question[] = [];
    const answer = this.#begun(question, due);
    for (let next = due.pop(); next !== undefined; next = due.pop()) {
      this.#decide(next, due);
    }
    return answer.yes;
  }

  #begun(question: Question, due: Question[]): Answer {
    const answer: Answer = { yes: false, askers: new Set() };
    this.#known.set(question, answer);
    due.push(question);
    return answer;
  }

  #decide(question: Question, due: Question[]): void {
    const answer = this.#known.get(question);
    if (answer === undefined || answer.yes) {
      return;
    }
    answer.yes = question.decide((other) => {
      const its = this.#known.get(other) ?? this.#begun(other, due);
      if (!its.yes) {
        its.askers.add(question);
      }
      return its.yes;
    });
    if (answer.yes) {
      answer.askers.forEach((asker) => due.push(asker));
      answer.askers.clear();
    }
  }
}
