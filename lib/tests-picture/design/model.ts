/**
 * A prototype of the model's structure: the types of the third trial.
 *
 * Nothing in `src` reads this. It exists so that the cases of the design can be written
 * as values and run: `evaluate.ts` says what a shape accepts, accounts for and produces,
 * and the tests beside it hold each case to what its source accepts.
 *
 * This is the half that holds shapes, definitions and the edges between them; the half
 * that holds an API's boundaries is `boundary.ts`.
 *
 * This file is a door: the types themselves are under `types/`, one concept a file, and
 * the checks read every file there. `types/shape.ts` holds the shapes, which are one
 * recursion: a new kind of shape and a new fact said of a shape are joined there.
 */

export type { TemplatePart } from './types/address.js';
export type {
  ArrayPart,
  Bare,
  ByKey,
  ByKind,
  Field,
  MatchedKeys,
  ObjectPart,
  Piece,
  RestShape,
  Shape,
  Template,
  Tested,
} from './types/shape.js';
export type { AtLeastOne, HavingOne } from './types/at-least-one.js';
export type { Deciding } from './types/deciding.js';
export type { Constant } from './types/constant.js';
export type { Resource } from './types/definition.js';
export type { Edge, EdgeTo } from './types/edge.js';
export type { Exact } from './types/exact.js';
export type { DefinitionId, ResourceId } from './types/identity.js';
export type { MediaRange } from './types/media-range.js';
export type { Method } from './types/method.js';
export type { Model } from './types/model.js';
export type { Bound, NumberPart } from './types/number.js';
export type { ParameterLocation } from './types/parameter-location.js';
export type { Pattern } from './types/pattern.js';
export type { Status, StatusCode } from './types/status.js';
export type { Step } from './types/step.js';
export type { StringPart } from './types/string.js';
