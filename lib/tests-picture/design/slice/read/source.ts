/**
 * Source text read as a tree in which every value says where it stands, so that every
 * refusal after this one can say where.
 *
 * `js-yaml` reads the grammar of JSON and YAML and gives offsets. This file turns offsets
 * into places, finds the duplicate keys the parser lets through, and sets the depth.
 */

import {
  boolCoreTag,
  EVENT_ID,
  floatCoreTag,
  getScalarValue,
  intCoreTag,
  NOT_RESOLVED,
  nullCoreTag,
  parseEvents,
  SCALAR_STYLE,
  YAMLException,
} from 'js-yaml';
import type { Event, ScalarEvent } from 'js-yaml';

export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/** The decoded reference tokens of a JSON Pointer. None is the root. */
export type Steps = readonly string[];

/**
 * Where a value stands: its pointer, and its line and column counted from 1, the column in
 * UTF-16 units. A value starts at its first character, an opening quote included; the text
 * of a YAML block scalar starts after its header.
 */
export interface Place {
  readonly steps: Steps;
  readonly where: { readonly line: number; readonly column: number } | 'given as a value';
}

type NotReadCase =
  'not well formed' | 'version' | 'dialect' | 'validity' | 'reference with no target';

/** A located rejection, of exactly one of the specification's three kinds. */
export type Rejection =
  | {
      readonly kind: 'NOT-READ';
      readonly case: NotReadCase;
      readonly place: Place;
      readonly why: string;
    }
  | {
      readonly kind: 'NOT-YET-BUILT';
      readonly capability: string;
      readonly place: Place;
      readonly why: string;
    }
  | {
      readonly kind: 'UNEXPRESSIBLE';
      readonly from: string;
      readonly to: string;
      readonly place: Place;
      readonly why: string;
    };

type Rejections = readonly [Rejection, ...Rejection[]];

export type Read<T> = Result<T, Rejections>;

interface Refused {
  readonly ok: false;
  readonly error: Rejections;
}

interface Placed {
  readonly place: Place;
}

/** `text` is the number as it is written and is its truth; `value` is the nearest double. */
interface NumberNode extends Placed {
  readonly kind: 'number';
  readonly text: string;
  readonly value: number;
}

export interface TextNode extends Placed {
  readonly kind: 'string';
  readonly value: string;
}

export type SourceNode =
  | (Placed & { readonly kind: 'null' })
  | (Placed & { readonly kind: 'boolean'; readonly value: boolean })
  | NumberNode
  | TextNode
  | (Placed & { readonly kind: 'array'; readonly items: readonly SourceNode[] })
  | (Placed & { readonly kind: 'object'; readonly members: ReadonlyMap<string, SourceNode> });

function unbuilt(place: Place, capability: string, why: string): Rejection {
  return { kind: 'NOT-YET-BUILT', capability, place, why };
}

function unread(place: Place, of: NotReadCase, why: string): Rejection {
  return { kind: 'NOT-READ', case: of, place, why };
}

/** The refusal of a value that Castr has not built a reading of. */
export function notYetBuilt(node: SourceNode, capability: string, why: string): Refused {
  return { ok: false, error: [unbuilt(node.place, capability, why)] };
}

/** The refusal of a document for what stands at a value, in one of the reader's five cases. */
export function notRead(node: SourceNode, of: NotReadCase, why: string): Refused {
  return { ok: false, error: [unread(node.place, of, why)] };
}

const LINE_FEED = '\n';
const CARRIAGE_RETURN = '\r';

/** The offset each line starts at. LF, CRLF and CR each end a line, as YAML 1.2 has it. */
function lineStarts(text: string): readonly number[] {
  const starts = [0];
  for (let at = 0; at < text.length; at += 1) {
    const ends =
      text[at] === LINE_FEED || (text[at] === CARRIAGE_RETURN && text[at + 1] !== LINE_FEED);
    if (ends) {
      starts.push(at + 1);
    }
  }
  return starts;
}

type PlaceAt = (offset: number, steps: Steps) => Place;

function placesIn(text: string): PlaceAt {
  const starts = lineStarts(text);
  return (offset, steps) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((starts[middle] ?? 0) <= offset) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    return { steps, where: { line: low + 1, column: offset - (starts[low] ?? 0) + 1 } };
  };
}

/** The offset an event's value starts at, where it has one. */
function startOf(event: Event): number | undefined {
  switch (event.type) {
    case EVENT_ID.MAPPING:
    case EVENT_ID.SEQUENCE:
      return event.start;
    case EVENT_ID.ALIAS:
      return event.anchorStart - 1;
    case EVENT_ID.SCALAR: {
      if (event.valueStart < 0) {
        return undefined;
      }
      const quoted =
        event.style === SCALAR_STYLE.SINGLE_QUOTED || event.style === SCALAR_STYLE.DOUBLE_QUOTED;
      return quoted ? event.valueStart - 1 : event.valueStart;
    }
    default:
      return undefined;
  }
}

/** The words `Number` reads as an infinity and YAML reads as text. */
const INFINITY_WORDS: ReadonlySet<string> = new Set(['Infinity', '+Infinity', '-Infinity']);

/**
 * The double nearest a plain scalar that is a number. The parser's tags call a number too
 * large for a double text, so one is found here, and is given as an infinity.
 */
function numberIn(text: string): number | undefined {
  const whole = intCoreTag.resolve(text, false, intCoreTag.tagName);
  if (whole !== NOT_RESOLVED) {
    return whole;
  }
  const decimal = floatCoreTag.resolve(text, false, floatCoreTag.tagName);
  if (decimal !== NOT_RESOLVED) {
    return decimal;
  }
  const beyond = Math.abs(Number(text)) === Infinity && !INFINITY_WORDS.has(text);
  return beyond ? Infinity : undefined;
}

/** Builds nodes from parser events, keeping every failure it meets. */
class NodeReader {
  readonly #text: string;
  readonly #placeAt: PlaceAt;
  readonly #events: readonly Event[];
  readonly #failures: Rejection[] = [];
  #next = 0;
  /** Where the last thing read starts: the place of a value that is not written. */
  #last = 0;

  constructor(text: string, placeAt: PlaceAt, events: readonly Event[]) {
    this.#text = text;
    this.#placeAt = placeAt;
    this.#events = events;
  }

  document(): Read<SourceNode> {
    const root = this.#document();
    while (this.#events[this.#next] !== undefined) {
      const extra = this.#document();
      this.#failures.push(unbuilt(extra.place, 'several documents', 'a second document'));
    }
    const unreadable = this.#failures.filter((failure) => failure.kind === 'NOT-READ');
    const [first, ...rest] = unreadable.length > 0 ? unreadable : this.#failures;
    return first === undefined ? { ok: true, value: root } : { ok: false, error: [first, ...rest] };
  }

  #document(): SourceNode {
    if (this.#take() === undefined) {
      const place = this.#placeAt(0, []);
      this.#failures.push(unbuilt(place, 'empty text', 'the text holds no document'));
      return { kind: 'null', place };
    }
    const node = this.#node([]);
    this.#take();
    return node;
  }

  #take(): Event | undefined {
    const event = this.#events[this.#next];
    this.#next += 1;
    return event;
  }

  /** Whether the collection being read ends here; its end is taken. */
  #ended(): boolean {
    const event = this.#events[this.#next];
    if (event !== undefined && event.type !== EVENT_ID.POP) {
      return false;
    }
    this.#next += 1;
    return true;
  }

  #node(steps: Steps): SourceNode {
    const event = this.#take();
    this.#last = (event && startOf(event)) ?? this.#last;
    const place = this.#placeAt(this.#last, steps);
    this.#refuseProperties(event, place);
    switch (event?.type) {
      case EVENT_ID.MAPPING:
        return { kind: 'object', place, members: this.#members(steps) };
      case EVENT_ID.SEQUENCE:
        return { kind: 'array', place, items: this.#items(steps) };
      case EVENT_ID.SCALAR:
        return this.#scalar(event, place);
      default:
        this.#failures.push(unbuilt(place, 'aliases', 'an alias stands for another value'));
        return { kind: 'null', place };
    }
  }

  #refuseProperties(event: Event | undefined, place: Place): void {
    if (event === undefined || !('tagStart' in event)) {
      return;
    }
    if (event.anchorStart >= 0) {
      this.#failures.push(unbuilt(place, 'anchors', 'the value has an anchor'));
    }
    if (event.tagStart >= 0) {
      this.#failures.push(unbuilt(place, 'explicit tags', 'the value has an explicit tag'));
    }
  }

  #items(steps: Steps): readonly SourceNode[] {
    const items: SourceNode[] = [];
    while (!this.#ended()) {
      items.push(this.#node([...steps, String(items.length)]));
    }
    return items;
  }

  #members(steps: Steps): ReadonlyMap<string, SourceNode> {
    const members = new Map<string, SourceNode>();
    while (!this.#ended()) {
      const key = this.#key(steps);
      if (key === undefined) {
        this.#node(steps);
        continue;
      }
      if (members.has(key.name)) {
        this.#failures.push(unread(key.place, 'not well formed', 'the key is given twice'));
      }
      members.set(key.name, this.#node(key.place.steps));
    }
    return members;
  }

  /** A scalar key is its text, quoted or plain. Its place has the steps of its member. */
  #key(steps: Steps): (Placed & { readonly name: string }) | undefined {
    const event = this.#events[this.#next];
    if (event?.type !== EVENT_ID.SCALAR) {
      const { place } = this.#node(steps);
      this.#failures.push(unbuilt(place, 'keys that are not scalars', 'the key is not a scalar'));
      return undefined;
    }
    this.#next += 1;
    this.#last = startOf(event) ?? this.#last;
    const name = getScalarValue(this.#text, event);
    const place = this.#placeAt(this.#last, [...steps, name]);
    this.#refuseProperties(event, place);
    return { name, place };
  }

  #scalar(event: ScalarEvent, place: Place): SourceNode {
    const text = getScalarValue(this.#text, event);
    if (event.style !== SCALAR_STYLE.PLAIN) {
      return { kind: 'string', place, value: text };
    }
    if (nullCoreTag.resolve(text, false, nullCoreTag.tagName) !== NOT_RESOLVED) {
      return { kind: 'null', place };
    }
    const truth = boolCoreTag.resolve(text, false, boolCoreTag.tagName);
    if (truth !== NOT_RESOLVED) {
      return { kind: 'boolean', place, value: truth };
    }
    const value = numberIn(text);
    if (value === undefined) {
      return { kind: 'string', place, value: text };
    }
    if (!Number.isFinite(value)) {
      this.#failures.push(unbuilt(place, 'numbers no double holds', 'the number is not finite'));
    }
    return { kind: 'number', place, text, value };
  }
}

/** The levels read, as the parser counts them: the document, each collection, a scalar. */
const DEEPEST = 512;
const TOO_DEEP = `nesting exceeded maxDepth (${String(DEEPEST)})`;

/** Reads JSON or YAML text. Where any failure is `NOT-READ`, only those are given. */
export function readText(text: string): Read<SourceNode> {
  const placeAt = placesIn(text);
  try {
    return new NodeReader(text, placeAt, parseEvents(text, { maxDepth: DEEPEST })).document();
  } catch (thrown: unknown) {
    if (!(thrown instanceof YAMLException)) {
      throw thrown;
    }
    const place = placeAt(thrown.mark?.position ?? 0, []);
    const failure =
      thrown.reason === TOO_DEEP
        ? unbuilt(place, 'deeper nesting', thrown.reason)
        : unread(place, 'not well formed', thrown.reason);
    return { ok: false, error: [failure] };
  }
}
