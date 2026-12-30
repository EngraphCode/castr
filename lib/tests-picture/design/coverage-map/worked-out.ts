/**
 * The constructs whose effect OpenAPI does not settle and that the model itself shows.
 *
 * A fact that can be worked out from the model is never recorded in it as well. So a report
 * finds each of these from the elements named here, and `Unsettled` holds only those that the
 * model cannot show.
 */

/**
 * Where OpenAPI 3.2.1 leaves a construct: what is undefined may contradict the specification,
 * and what is left to its reader is any of several ways that all comply ("Undefined and
 * Implementation-Defined Behavior").
 */
type Status = 'undefined' | 'left to its reader';

interface WorkedOut {
  readonly status: Status;
  /** The clause that leaves it open. */
  readonly clause: string;
  /** What shows it. Every name is one `elements()` gives. */
  readonly from: readonly string[];
  /** What finds it, or that a report has still to. */
  readonly by: 'pathsSaidTwice' | 'contentOfNoMediaType' | 'not yet built';
}

export const WORKED_OUT = {
  'a path said twice': {
    status: 'undefined',
    clause: 'Path Item Object, `$ref`: a field in both the defined and the referenced object',
    from: ['PathItem.from'],
    by: 'pathsSaidTwice',
  },
  'a cookie as a header': {
    status: 'undefined',
    clause: 'Parameter Object: "Cookie" as the name of a parameter in a header',
    from: ['Parameter.name', 'Parameter.location'],
    by: 'not yet built',
  },
  'a style with no form for the kind of value': {
    status: 'undefined',
    clause: 'Style Examples: "The behavior of combinations marked _n/a_ is undefined."',
    from: ['Styled.style', 'Styled.explode', 'Carried[shape].shape', 'Parameter.location'],
    by: 'not yet built',
  },
  'two transfer encodings that disagree': {
    status: 'undefined',
    clause: 'Encoding Object: `Content-Transfer-Encoding` that disallows its `contentEncoding`',
    from: ['Encoding.headers', 'StringContent.written'],
    by: 'not yet built',
  },
  'a key that chooses in a form not described': {
    status: 'undefined',
    clause: 'Discriminator Object: a configuration "that is not described above"',
    from: ['Discriminator.key', 'Discriminator.mapping', 'Shape[some]', 'Shape[one]', 'Shape[all]'],
    by: 'not yet built',
  },
  'a key that chooses and may be absent': {
    status: 'undefined',
    clause: 'Discriminator Object, 3.1 only: "the behavior when the property is absent"',
    from: ['Discriminator.key', 'Discriminator.otherwise', 'Field.presence'],
    by: 'not yet built',
  },
  'content of no media type': {
    status: 'left to its reader',
    clause: 'Request Body Object, `content`: a map with no entry',
    from: ['Body.content'],
    by: 'contentOfNoMediaType',
  },
  'an example in a form not stated': {
    status: 'left to its reader',
    clause: 'Example Object: `value` and `example` "for non-JSON targets"',
    from: ['Example.value', 'MediaRange'],
    by: 'not yet built',
  },
  'a parameter that a link does not tell apart': {
    status: 'left to its reader',
    clause: 'Link Object: a parameter that two parameters may be, its place not given',
    from: ['Follow.parameters', 'Follow.operation', 'Operation.parameters'],
    by: 'not yet built',
  },
  'text that several types read': {
    status: 'left to its reader',
    clause: 'Parsing and Serializing: a value that more than one of its types can be read as',
    from: ['Carried[shape].shape', 'ByKind'],
    by: 'not yet built',
  },
  'a style for a value within a value': {
    status: 'left to its reader',
    clause: 'Appendix C: objects or arrays "where no behavior is clearly specified for them"',
    from: ['Styled.style', 'Carried[shape].shape'],
    by: 'not yet built',
  },
  'two texts side by side in XML': {
    status: 'left to its reader',
    clause: 'XML Object: "two `text` nodes adjacent to each other"',
    from: ['XmlNode[text]', 'ObjectPart.fields'],
    by: 'not yet built',
  },
  'a null in XML': {
    status: 'left to its reader',
    clause: 'XML Object: "the behavior of serializing `null` values"',
    from: ['ByKind.null', 'MediaRange'],
    by: 'not yet built',
  },
} satisfies Readonly<Record<string, WorkedOut>>;
