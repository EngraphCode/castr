/**
 * The words of a refusal, for a person to read. Every stage gives its parts as data, in one
 * form, and this is the one place that makes a sentence of them. Nothing of the compiler
 * reads it.
 */

import type { ResourceId, Step } from '../../model.js';
import type { TemplatePart } from '../../types/address.js';
import type { Place } from '../../types/place.js';
import type { CloseRefusal } from '../close.js';
import type { EditRefusal, OperationAddress } from '../edit/refusal.js';
import { printMediaType } from '../grammar/media-type.js';
import { printMethod } from '../grammar/method.js';
import { printPointer } from '../grammar/pointer.js';
import { printStatus } from '../grammar/status.js';
import type { Rejection, SourceNode, Words } from '../read/source.js';
import type { ModelPlace, WriterRefusal } from '../write/refusal.js';

/** A refusal of any stage. `stage` and `kind` tell what its place and its reason hold. */
export type Refusal = Rejection | CloseRefusal | WriterRefusal | EditRefusal;

const KINDS: Readonly<Record<SourceNode['kind'], string>> = {
  null: 'null',
  boolean: 'true or false',
  number: 'a number',
  string: 'text',
  array: 'an array',
  object: 'an object',
};

function words(said: Words): string {
  if (typeof said === 'string') {
    return said;
  }
  switch (said.says) {
    case 'a field of':
      return `a field of ${said.part}`;
    case 'the keyword':
      return `the keyword ${said.keyword}`;
    case 'the type':
      return `the type ${said.type}`;
    case 'missing':
      return `${said.field} is missing`;
    case 'no operation':
      return `no operation is named ${said.name}`;
    case 'wanted':
      return `${KINDS[said.kind]} is wanted here`;
  }
}

function sourcePlace({ steps, where }: Place): string {
  const line = where === 'given as a value' ? where : `line ${where.line}, column ${where.column}`;
  return steps.length === 0 ? line : `${printPointer(steps)} (${line})`;
}

function templated(path: readonly TemplatePart[]): string {
  return path
    .map((one) => (one.part === 'text' ? one.text : `the variable ${one.name}`))
    .join(', ');
}

/** A step in the model, in words. */
function step(one: Step): string {
  switch (one.step) {
    case 'named':
      return one.name;
    case 'field':
    case 'webhook':
    case 'header':
    case 'example':
    case 'callback':
      return `the ${one.step} ${one.name}`;
    case 'position':
    case 'pattern':
    case 'branch':
    case 'call':
      return `the ${one.step} ${one.index}`;
    case 'after':
      return 'the items after the positions';
    case 'contains':
      return 'the items that are counted';
    case 'pattern-keys':
      return `the keys of the pattern ${one.index}`;
    case 'rest':
      return 'the other keys';
    case 'names':
      return 'the names of keys';
    case 'test':
      return 'the test';
    case 'then':
      return 'what holds where the test does';
    case 'otherwise':
      return 'what holds where the test does not';
    case 'negated':
      return 'what is negated';
    case 'over':
      return 'what accounts for the rest';
    case 'keys':
      return 'the keys left over';
    case 'items':
      return 'the items left over';
    case 'content':
      return 'the content of the string';
    case 'data':
      return `the data at ${one.path.map(String).join(', ')}`;
    case 'part':
      return `the ${one.kind} ${one.name}`;
    case 'path':
      return `the path ${templated(one.path)}`;
    case 'method':
      return printMethod(one.method);
    case 'parameter':
      return `the ${one.location} parameter ${one.name}`;
    case 'body':
      return 'the body';
    case 'response':
      return `the response ${printStatus(one.on)}`;
    case 'media':
      return `the content ${printMediaType(one.range)}`;
    case 'each':
      return 'each value of the sequence';
    case 'encoding':
      return 'the encodings';
    case 'follow':
      return `the link ${one.name}`;
  }
}

function resource(id: ResourceId): string {
  return id.resource === 'identified' ? id.as : 'the document';
}

function modelPlace({ definition, steps }: ModelPlace): string {
  return [resource(definition.resource), ...[...definition.place, ...steps].map(step)].join(' > ');
}

function operation(address: OperationAddress): string {
  return address.by === 'name' ? address.name : `${printMethod(address.method)} ${address.path}`;
}

function asked(why: EditRefusal['why']): string {
  const { asked: said } = why;
  switch (said.edit) {
    case 'select operations':
      return said.edit;
    case 'add a response':
      return `${said.edit} ${printStatus(said.on)} to ${operation(said.operation)}`;
    case 'add a property':
      return `${said.edit} ${said.property} to ${operation(said.operation)}`;
  }
}

function whyNotEdited(one: EditRefusal): string {
  switch (one.kind) {
    case 'UNKNOWN-OPERATION':
      return `no operation is ${operation(one.why.operation)}`;
    case 'UNKNOWN-RESPONSE':
      return 'it has no response at that status';
    case 'UNKNOWN-MEDIA-TYPE':
      return 'it has no content of that media type';
    case 'CLASH':
      return 'it is there already';
    case 'SHARED':
      return `${one.why.sharedWith.length} other operations use it`;
    case 'NO-OBJECT':
      return 'it holds no object';
    case 'NARROWS':
      return 'a value accepted now would be refused';
    case 'MAY-MATCH-TWICE':
      return `a value may match both branch ${one.why.branches[0]} and branch ${one.why.branches[1]}`;
    case 'DOES-NOT-HOLD-TOGETHER':
      return one.why.fault.fault;
    case 'STILL-LED-TO':
      return 'something kept still leads to it';
    case 'NOT-YET-BUILT':
      return one.why.of;
  }
}

/** What was being done, or what it was done to. */
function subject(one: Refusal): string {
  if (one.stage === 'edit') {
    return asked(one.why);
  }
  const { of } = one.why;
  return typeof of === 'object' && 'from' in of ? `from ${of.from} to ${of.to}` : words(of);
}

/** One line: the kind of the refusal, what it is of, where, and why. */
export function renderRefusal(one: Refusal): string {
  const at = one.stage === 'read' ? sourcePlace(one.at) : modelPlace(one.at);
  const why = one.stage === 'edit' ? whyNotEdited(one) : words(one.why.because);
  return `${one.kind}: ${subject(one)}, at ${at}: ${why}`;
}
