import type { ReaderVerdict } from '../../refusals/reader-cases.js';
import type { StructureOutput } from '../structure-verdict.js';
import type { Cell } from '../verdict.js';

/**
 * The picture's columns, by what is read from a generator's output: whether it decides a
 * sample as the reference does, or whether it holds what a construct states.
 */
type Column =
  | 'Zod validators decide'
  | 'TypeScript types decide'
  | 'Zod validators hold'
  | 'TypeScript types hold'
  | 'endpoint definitions hold';

type RecordedVerdict = Exclude<Cell['verdict'], 'missing'>;

const VERDICTS: readonly RecordedVerdict[] = ['right', 'wrong', 'refused', 'crashed', 'not judged'];

/**
 * What one generator does with the rows of one family of constructs. It records what is
 * true, and accepts none of it. A row that has a case and is recorded nowhere is missing:
 * the generator ran, and its output has nothing of the construct in it.
 *
 * A right cell in a column that decides means the output decided every sample as the
 * reference did; or, for a type proposed to leave the construct to its companion, that it
 * admitted every sample the reference accepts. A right cell in a column that holds means
 * the value is somewhere in the output, or that the output differs without the construct.
 * It does not say the value is in the right place.
 */
export type FamilyExpectations = Readonly<
  Partial<Record<Column, Readonly<Partial<Record<RecordedVerdict, readonly string[]>>>>>
>;

type RecordedCells = Readonly<Partial<Record<string, RecordedVerdict>>>;

/** What one generator does with every case, by column and by the identity of the row. */
export type Expectations = Readonly<Record<Column, RecordedCells>>;

/** What one generator does with the whole documents. */
export interface DocumentExpectations {
  /**
   * By the name of each document not converted in every output: what became of the Zod
   * validators, the types and the endpoint definitions, in that order.
   */
  readonly notConverted: Readonly<Record<string, string>>;
  /** The rows Oak's document uses whose cell would stop a consumer. */
  readonly rowsThatStopOak: readonly string[];
}

/**
 * What one generator does with each input of the reader's cases, by the input's name: the
 * verdict, and its own words.
 */
export type ReaderExpectations = Readonly<
  Record<string, { readonly verdict: ReaderVerdict; readonly says: string }>
>;

/** Everything one generator is held to. */
export interface GeneratorRecord {
  readonly cells: Expectations;
  /** Every reason given for a cell that is missing where the output is read for a value. */
  readonly missingBecause: Readonly<Record<StructureOutput, readonly string[]>>;
  readonly documents: DocumentExpectations;
  readonly reader: ReaderExpectations;
}

function joinColumn(families: readonly FamilyExpectations[], column: Column): RecordedCells {
  const verdictOf = new Map<string, RecordedVerdict>();
  for (const family of families) {
    for (const verdict of VERDICTS) {
      for (const rowId of family[column]?.[verdict] ?? []) {
        if (verdictOf.has(rowId)) {
          throw new Error(`${rowId} is recorded twice in "${column}"`);
        }
        verdictOf.set(rowId, verdict);
      }
    }
  }
  return Object.fromEntries(verdictOf);
}

/**
 * Joins the files of one generator. A row recorded twice in a column is an error, since
 * only one of the two could be held to.
 */
export function joinFamilies(families: readonly FamilyExpectations[]): Expectations {
  return {
    'Zod validators decide': joinColumn(families, 'Zod validators decide'),
    'TypeScript types decide': joinColumn(families, 'TypeScript types decide'),
    'Zod validators hold': joinColumn(families, 'Zod validators hold'),
    'TypeScript types hold': joinColumn(families, 'TypeScript types hold'),
    'endpoint definitions hold': joinColumn(families, 'endpoint definitions hold'),
  };
}

/** The cells of a run in the form they are recorded in: every one that is not missing. */
export function recordedCells(cells: ReadonlyMap<string, Cell>): RecordedCells {
  const recorded = new Map<string, RecordedVerdict>();
  for (const [rowId, { verdict }] of cells) {
    if (verdict !== 'missing') {
      recorded.set(rowId, verdict);
    }
  }
  return Object.fromEntries(recorded);
}
