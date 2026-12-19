import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../../refusals/judge.js';
import {
  EVERY,
  NUMBER,
  ROOT,
  STRING,
  all,
  fields,
  identified,
  model,
  object,
} from '../../build.js';
import { canonical } from '../../canonical.js';
import { asStated } from '../../evaluate.js';
import { constantOf } from '../../exact.js';
import { describing, one } from '../../fragments/build.js';
import { heardTogether } from '../../heard.js';
import type { Constant, DefinitionId, Shape } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Root } from '../../root.js';
import { saying } from '../../shapes.js';
import { writeSchema } from '../../slice/write/json-schema/schema.js';
import type { Destination } from '../../slice/write/json-schema/scope.js';
import { notYetBuilt } from '../../slice/write/refusal.js';
import type { ModelPlace, Written } from '../../slice/write/refusal.js';
import { writeShape } from '../../slice/write/zod/schema.js';
import type { Scope } from '../../slice/write/zod/scope.js';
import type { Place } from '../../types/place.js';
import { owedIn } from '../kinds.js';

import { UNDEFINED_KEYWORDS } from './undefined-keywords.js';

function keywords(stated: Readonly<Record<string, JsonValue>>): ReadonlyMap<string, Constant> {
  return new Map(Object.entries(stated).map(([name, value]) => [name, constantOf(value)]));
}

function carrying(stated: Readonly<Record<string, JsonValue>>, of: Shape): Shape {
  return saying({ extensions: keywords(stated) }, of);
}

const PAYMENT = object({ fields: fields({ card: STRING, address: STRING, more: EVERY }) });
const PAYMENT_SCHEMA = {
  type: 'object',
  properties: { card: { type: 'string' }, address: { type: 'string' }, more: {} },
};

const VALUES: readonly JsonValue[] = [{ card: '1' }, { card: 1 }, { more: { card: 2 } }, [], 'a'];

function answersOf(shape: Shape): readonly boolean[] {
  return VALUES.map((value) => asStated(model(shape), { present: true, value }).accepted);
}

describe('P8i: undefined keywords', () => {
  it('owes nothing', () => {
    expect(owedIn(UNDEFINED_KEYWORDS)).toEqual([]);
  });
});

/** A schema of Draft-07 that states `prefixItems`, which that draft does not define. */
const OLDER = identified('older.json');
const PREFIX: Place = { steps: ['prefixItems'], where: { line: 1, column: 40 } };

describe('a keyword that the version of its document does not define, and a later one does', () => {
  const holding = (is: Shape, ignored: Root['record']['ignored']): Root => {
    const root = describing({}, { shape: [one({ resource: OLDER, place: [] }, is)] }, [OLDER]);
    return { ...root, record: { ...root.record, ignored } };
  };

  it('is named as ignored, with why, and the model holds together', () => {
    const why = 'a keyword that the version of its document does not define';
    const root = holding(PAYMENT, [{ name: 'prefixItems', place: PREFIX, why }]);

    expect(faultsIn(root)).toEqual([]);
    expect(root.record.ignored).toEqual([{ name: 'prefixItems', place: PREFIX, why }]);
  });

  it('is never said of the shape, where a writer of a later version would give it a meaning', () => {
    expect(faultsIn(holding(carrying({ prefixItems: [] }, PAYMENT), []))).toMatchObject([
      { fault: 'keyword only said', name: 'prefixItems' },
    ]);
  });
});

describe('a keyword nothing defines', () => {
  it('changes no answer, whatever its value', () => {
    const own = { 'ui:widget': 'card', mustMatch: { type: 'null' }, rank: 1 };
    const judge = new Ajv2020({ strict: false }).compile({ ...PAYMENT_SCHEMA, ...own });

    expect(answersOf(carrying(own, PAYMENT))).toEqual(VALUES.map((value) => judge(value)));
  });

  // Ajv is no judge of these: it obeys each as the older draft that defined it did.
  it('changes no answer under a name an older draft defined', () => {
    const own = {
      dependencies: { card: ['address'] },
      $recursiveAnchor: 'node',
      $recursiveRef: '#',
    };
    const judge = new Ajv2020().compile(PAYMENT_SCHEMA);

    expect(answersOf(carrying(own, PAYMENT))).toEqual(VALUES.map((value) => judge(value)));
  });

  it('is heard with its value where it applies, and each value is kept where two are given', () => {
    const read = all(carrying({ rank: 1, unit: 'cm' }, NUMBER), carrying({ rank: 2 }, NUMBER));
    const outcome = asStated(model(read), { present: true, value: 1 });

    expect(outcome.accepted && heardTogether(outcome.notes.heard).extensions).toEqual(
      new Map([
        ['rank', [constantOf(1), constantOf(2)]],
        ['unit', [constantOf('cm')]],
      ]),
    );
  });

  it('is one value however it is written, and canonical loses none', () => {
    const inner = carrying({ rank: 2, unit: 'cm' }, NUMBER);

    expect(canonical(carrying({ rank: 1 }, all(inner)))).toEqual({
      kind: 'said',
      said: { extensions: keywords({ rank: 1, unit: 'cm' }) },
      of: all(carrying({ rank: 2 }, NUMBER)),
    });
    expect(canonical(carrying({ rank: 2 }, all(inner)))).toEqual(inner);
    expect(canonical({ kind: 'said', said: { extensions: new Map() }, of: NUMBER })).toEqual(
      NUMBER,
    );
  });

  // To copy `dependencies` would be to have Ajv obey it, so it is refused and never left out.
  it('is refused by each writer that would have to write it', () => {
    const shape = carrying({ dependencies: {}, rank: 1 }, STRING);
    const place = { definition: ROOT, steps: [] };
    const refer = (_to: DefinitionId, at: ModelPlace): Written<never> =>
      notYetBuilt(at, 'references', 'none is here');
    const scope: Scope = {
      write: (inner, at) => writeShape(inner, at, scope),
      look: () => undefined,
      refer,
    };
    const json: Destination = { target: 'json-schema', look: () => undefined, refer };
    const refused = notYetBuilt(place, 'annotations', 'extensions');

    expect(writeShape(shape, place, scope)).toEqual(refused);
    expect(writeSchema(shape, place, json)).toEqual(refused);
  });
});
