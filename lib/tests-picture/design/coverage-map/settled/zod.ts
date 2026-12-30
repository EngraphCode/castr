/** What Zod states that the model holds, or that is outside it by a clause of the specification. */

import type { KindsByList } from '../kinds.js';

const OUTSIDE_VALUES = { refused: 'SPEC-P-5, by Appendix A: not in the value domain' } as const;
const AUTHOR_CODE = { refused: 'SPEC-P-2, by Appendix A: a function its author supplied' } as const;
const CHANGES_VALUE = {
  refused: 'SPEC-P-2: what it produces differs by more than a default or a dropped key',
} as const;
/** Outside the model by a clause, for a construct Appendix A's table has no row for yet. */
const NO_ROW_VALUES = {
  refused: 'SPEC-P-5: not in the value domain; Appendix A has no row for it, and is owed one',
} as const;
const NO_ROW_CODE = {
  refused:
    'SPEC-P-2: a function its author supplied; Appendix A has no row for it, and is owed one',
} as const;
const SIZE = { refused: 'SPEC-P-5, by Appendix A: a check on a set, a map or a file' } as const;

export const SETTLED_ZOD: KindsByList = {
  'Zod schema': {
    $ZodAny: { held: ['Shape[every]'] },
    $ZodArray: { held: ['ByKind.array', 'ArrayPart.after'] },
    $ZodBigInt: OUTSIDE_VALUES,
    $ZodBigIntFormat: OUTSIDE_VALUES,
    $ZodBoolean: { held: ['ByKind.boolean'] },
    $ZodCatch: CHANGES_VALUE,
    $ZodCodec: AUTHOR_CODE,
    $ZodCustom: AUTHOR_CODE,
    $ZodCustomStringFormat: NO_ROW_CODE,
    $ZodDate: OUTSIDE_VALUES,
    $ZodDefault: { held: ['Shape[absent-becomes]'] },
    $ZodFile: OUTSIDE_VALUES,
    $ZodFunction: NO_ROW_VALUES,
    $ZodIntersection: { held: ['Shape[all].unknownKeys'] },
    $ZodLazy: { held: ['Shape[reference]', 'Edge.target', 'Definition'] },
    $ZodLiteral: { held: ['Shape[values]', 'Constant'] },
    $ZodMap: OUTSIDE_VALUES,
    $ZodNaN: OUTSIDE_VALUES,
    $ZodNever: { held: ['Shape[none]'] },
    $ZodNull: { held: ['ByKind.null'] },
    $ZodNullable: { held: ['ByKind.null'] },
    $ZodObject: {
      held: ['ByKind.object', 'ObjectPart.fields', 'ObjectPart.rest', 'Field.presence'],
    },
    $ZodOptional: { held: ['Field.presence'] },
    $ZodPipe: AUTHOR_CODE,
    $ZodPrefault: { held: ['Shape[absent-becomes].checked'] },
    $ZodPreprocess: AUTHOR_CODE,
    $ZodPromise: NO_ROW_VALUES,
    $ZodSet: OUTSIDE_VALUES,
    $ZodString: { held: ['ByKind.string'] },
    $ZodSuccess: CHANGES_VALUE,
    $ZodSymbol: OUTSIDE_VALUES,
    $ZodTransform: AUTHOR_CODE,
    $ZodTuple: { held: ['ArrayPart.positions', 'ArrayPart.after'] },
    $ZodUndefined: OUTSIDE_VALUES,
    $ZodUnion: { held: ['Shape[first]'] },
    $ZodUnknown: { held: ['Shape[every]'] },
    $ZodVoid: OUTSIDE_VALUES,
    $ZodXor: { held: ['Shape[one]'] },
  },
  'Zod check': {
    $ZodCheckBigIntFormat: OUTSIDE_VALUES,
    $ZodCheckGreaterThan: { held: ['NumberPart.least', 'Bound.exclusive'] },
    $ZodCheckLengthEquals: { held: ['StringPart.length', 'ArrayPart.length'] },
    $ZodCheckLessThan: { held: ['NumberPart.most', 'Bound.exclusive'] },
    $ZodCheckMaxLength: { held: ['StringPart.length', 'ArrayPart.length'] },
    $ZodCheckMaxSize: SIZE,
    $ZodCheckMimeType: SIZE,
    $ZodCheckMinLength: { held: ['StringPart.length', 'ArrayPart.length'] },
    $ZodCheckMinSize: SIZE,
    $ZodCheckOverwrite: AUTHOR_CODE,
    $ZodCheckSizeEquals: SIZE,
  },
};
