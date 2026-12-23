# Amendment 0.12.0: the model, the half that holds shapes

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: **SPEC-N-1**, the open item "the model's concrete structure", with a new **Appendix D**
that answers it. This file holds sections D.1 to D.14: what a shape is, what is said of one, and
how one shape names another. The boundaries of an API, the whole description and the record of
what was read are in the other half of the appendix.

## 1. SPEC-AR-2, one sentence at its end

### New text

> The structure is Appendix D. A description that has a fault Appendix D names is never written
> from.

### What it replaces

Nothing there. In section 12 the item SPEC-N-1 is removed, once both halves of Appendix D are in
the text. It said:

> - **SPEC-N-1** The model's concrete structure, including how it carries reference identity
>   and evaluation that is not local to one node.

## 2. Appendix D: new text

### D.1 How to read this appendix

A word in `code type` is the name the model gives a thing. Where a thing is one of several
_alternatives_, it carries the name of its alternative, so that no reader has to guess. A field is
always there unless it is called optional. An optional field that is absent was not stated.

A shape answers three questions about a value:

- **Does it accept the value?**
- **What does it account for?** A shape accounts for a key of an object when it names the key or
  states a policy that covers it, and for an item of an array in the same way. Closing an object
  (SPEC-P-1) rests on this answer.
- **What does it produce?** That is the value it accepted, with each default that fills added and
  each dropped key gone.

A shape used only as a _test_ does not close the value it tests, and what it would produce is not
used. It accounts for nothing, save in two places that say otherwise: the `test` of a `when`, and
`contains`. Each place below that is a test says so.

A shape has an answer for a value that is _absent_: a key that is not there, or a position after the
last item. It refuses, unless a default fills the place (`absent-becomes`).

### D.2 The eighteen kinds of shape

Four stand alone.

- `every` accepts every value.
- `none` accepts no value.
- `by-kind` says which of the six kinds of value it accepts, and what it asks of each (D.3). It holds
  `kinds`, which names at least one kind.
- `values` accepts exactly the values it lists. It holds `values`, at least one constant (D.4).

Six are made from other shapes. `all`, `some`, `one` and `first` each hold at least one, in `of`. The
shapes held are its _branches_.

- `all` accepts what every branch accepts, and accounts for what any of them does. What the
  branches produce is joined; where that cannot be one value, the value is refused. It may state
  `unknownKeys`, whose one value is `together`. This is a Zod intersection: a branch does not refuse
  or drop a key that another branch accounts for, and a key is refused as unknown only if every
  branch refuses it.
- `some` accepts what at least one branch accepts. Every branch that accepts accounts for what it
  knows. The branches have no order, so those that accept one value must produce one value. No check
  finds a `some` or a `one` that breaks this yet.
- `one` accepts what exactly one branch accepts.
- `first` asks its branches in order, and the first that accepts decides. The order is meaning.
- `by-key` lets one key of an object choose the branch. Its branches are in `branches`, below.
- `not` holds one shape, in `of`, as a test. It accepts what that shape refuses, and accounts for
  nothing.

Inside an `all` whose unknown keys are `together`, a `some` or a `first` may find that no branch
accepts. If exactly one branch refused for no reason but a check or an unknown key, the choice
answers as that branch does, and the `all` then asks whether another of its branches accounts for
the key.

`by-key` accepts an object and no other value. It holds:

- `key`: the key that chooses.
- `branches`: at least one. Each has `on`, at least one thing the key may hold, and `shape`. A thing
  in `on` is a constant that is null, a boolean, a number or a string, or it is `absent`: the key is
  not there.
- `otherwise`: what happens where the key chooses no branch. It is `refuse`, or
  `the first that accepts`, which asks the branches in order.

The branch the key chooses decides alone. No other is asked. An OpenAPI discriminator is not this
(D.7).

Six pass a value on, or look at it in a way of their own.

- `when` holds `test`, a shape used as a test, and may hold `then` and `otherwise`. A value the test
  accepts must be accepted by `then`; any other by `otherwise`. A part that is absent asks nothing. A
  test that accepts accounts for what it names, as JSON Schema says of `if`.
- `template` accepts a string that can be cut into its `pieces`, at least one, in their order. A
  piece is a `text`, which holds that `text` as it stands, or a `value`, which holds a `shape` and a
  `presence`, `required` or `optional`. The text of a string is itself; of `null`, `true` and
  `false`, the word; of a number, its digits, with a sign and a point where it has them, with no
  power of ten, and with no point where the shape asks for a whole number. Zeros before the digits
  are passed over. The text of a listed value is the one JavaScript gives it. An array and an object
  have none. A piece has a meaning where its shape is `every`, `none`, `by-kind`, `values`,
  `template`, `some`, `first`, or something said of one of these or a reference to one. No check
  finds a piece of another kind yet.
- `tested` holds `of`, a shape, and `by`, a test of what `of` produces. So `by` sees a default that
  was filled, and does not see a key that was dropped.
- `rest-of` closes a composition from outside. It holds `over`, the shape that is composed, and may
  hold `keys` and `items`: the shape of each key, and of each item, that `over` does not account for.
  `keys` may also be `dropped`.
- `absent-becomes` is a default that fills. It holds `of`, a shape; `value`, a constant; and
  `checked`, whether that value must itself be accepted by `of`. It fills a key that may be absent,
  or a position after the last item. A key that must be there is never filled.
- `said` holds what is `said` of a shape (D.7), and the shape, in `of`. It changes no answer.

Two are references: `reference` and `reference-in-scope`. D.10 says what they hold.

The shape in `of` is never itself a `said`, in a `said` or in an `absent-becomes`. So a thing is said
once, and of the whole.

### D.3 What is asked of each kind of value

`by-kind` may name `null`, `boolean`, `number`, `string`, `array` and `object`. A kind that is not
named is refused. A kind marked `any` is accepted, with nothing asked. Of null and of a boolean that
is all that can be said. Of the others, one of these parts may stand in the place of `any`.

**A number** may have, each optional:

- `whole`: it has no fractional part. `1.0` is whole (section 3, "Value").
- `least` and `most`: a bound. A bound is a `value`, an exact number, and `exclusive`, whether the
  bound itself is refused.
- `multipleOf`: an exact number, of which it is an exact multiple.
- `nearMultipleOf`: an exact number, of which it is a multiple as Zod tests it. Zod divides in
  JavaScript numbers, and takes a quotient that is nearer to a whole number than four times the
  machine epsilon, or four times that and the quotient's own size where that is above 1. Every
  JavaScript number that is a multiple passes, and some that are not do too.
- `format`: D.5.

**A string** may have, each optional:

- `length`, with `least` and `most`, each optional, counted in code points. Where the string is
  content that is bytes, which its media type says, the count is of octets.
- `patterns`: regular expressions (D.6), all of which must match.
- `format`: D.5.

**An array** has `after`, and may have the rest:

- `positions`: a shape for the first item, the second, and so on. An array may be shorter.
- `after`: the shape of each item past the positions, or `unstated`. Unstated accepts any item and
  accounts for none.
- `contains`: a test of items. It holds `shape`, `least`, which is always stated, and `most`, which
  is optional: how many items must pass. It accounts for each item that passes, even where `least`
  is 0.
- `length`, with `least` and `most`, each optional.
- `distinct`: no two items are equal.

**An object** has `rest`, and may have the others:

- `fields`: by key, a `presence`, which is `required` or `optional`, and a `shape`.
- `patterns`: a list. Each entry says which keys it is for and the `shape` of their values. It says
  which by `pattern`, a regular expression, or by `keys`, a shape used as a test of the key. A
  pattern or a shape of keys fills no absent key.
- `required`: keys that must be there and have no field. Naming a key here does not account for it.
- `names`: a test that every key must pass, as a string.
- `rest`: what happens to a key that no field and no pattern is for. It is a shape the value must
  satisfy, or `dropped`, or `unstated`. These are the four policies of SPEC-P-1: `none` is closed,
  `every` is open, any other shape is constrained, and `dropped` is stripped. `unstated` says that
  the source states none.
- `count`, with `least` and `most`, each optional: how many keys.

A key that has a field and matches patterns must satisfy all of them. What is produced of it is what
its field produces, or the first pattern in the list where it has none.

A `by-kind` whose object is `any` says nothing of objects. One whose object is a part with nothing in
it but `rest: unstated` does: its source named objects. SPEC-P-1 closes the second and not the first.

### D.4 Constants and exact numbers

A _constant_ is a value that a schema states. It is `null`; or a `boolean`, a `number` or a `string`,
each with its `value`; or an `array`, with its `items`; or an `object`, with its `members` by key.

A number in a constant, a bound or a multiple is an _exact number_: a `coefficient` and an
`exponent`, both whole numbers of any size, which stand for the coefficient times ten to the power of
the exponent. `2.50` is 25 and −1. Each number has one form: the coefficient does not end in 0, and
zero is 0 and 0. Nothing in the model passes through a JavaScript number, so `9007199254740993` is
held as it is. Whether an output can say it is for the writer (SPEC-P-9).

Every count in the model, of characters, items or keys, is a whole number of any size.

### D.5 Formats

A format is in the part of a number or a string only where it decides something of that kind of value.
A name that decides nothing is said of the shape (D.7).

**A format of a string** has a `name`, and `whose` meaning the name has. One name can have two meanings
that accept different texts, and then they are two formats. `whose` is one of three:

- `shared`: the plain meaning of the name. It is the meaning that JSON Schema Draft 2020-12 gives; if
  that gives none, the one that the OpenAPI registry of formats gives; and if neither does, Zod's.
- `draft-07`: the meaning Draft-07 gives, where it is another.
- `zod`: the meaning Zod gives, where it is another.

So `whose` tells meanings apart, and never says which document a shape was read from. The `email` of an
OpenAPI document is `shared`.

_Shared, with nothing to choose_, forty-eight names:

- From JSON Schema Draft 2020-12 (Validation, section 7.3), nineteen: `date`, `date-time`, `duration`,
  `email`, `hostname`, `idn-email`, `idn-hostname`, `ipv4`, `ipv6`, `iri`, `iri-reference`,
  `json-pointer`, `regex`, `relative-json-pointer`, `time`, `uri`, `uri-reference`, `uri-template`,
  `uuid`.
- From the OpenAPI registry, fifteen: `base64url`, `char`, `date-time-local`, `decimal128`,
  `http-date`, `int64`, `language`, `media-range`, `sf-binary`, `sf-boolean`, `sf-string`,
  `sf-token`, `time-local`, `uint64`, `unixtime`.
- From Zod, fourteen: `base64`, `credit-card`, `cuid`, `cuid2`, `currency-code`, `e164`, `emoji`,
  `hex`, `iban`, `ipv4-cidr`, `ipv6-cidr`, `ksuid`, `ulid`, `xid`.

_Shared, with something to choose_, five names, all from Zod:

- `url`: an address the WHATWG URL Standard parses, which is not a `uri`. `hostname` and `protocol` are
  optional expressions that those parts must match.
- `nanoid`: of that `length`.
- `mac`: with that `delimiter`.
- `jwt`: a JSON Web Token, signed by that `algorithm` where one is named.
- `hash`: by an `algorithm`, one of `md5`, `sha1`, `sha256`, `sha384` and `sha512`, in an `encoding`,
  one of `hex`, `base64` and `base64url`.

_Draft-07's_, two: `email` (RFC 5322) and `hostname` (RFC 1034).

_Zod's_:

- `email`, `duration` and `base64url`, with nothing to choose.
- `cuid`, `cuid2`, `duration`, `e164`, `email`, `emoji`, `ksuid`, `ulid` and `xid`, each with a
  `pattern`, an expression its author gave (D.6). The expression decides alone. The name is kept because
  the schema states it.
- `date-time`: `offset`, whether an offset may stand where `Z` would; `local`, whether there may be
  neither; and, optional, `precision`. Precision is `minute`, or the exact number of digits after the
  seconds. Where it is absent, any number of digits may follow.
- `time`: a time of day with no zone. `precision` is optional, as above.
- `uuid`: an identifier of RFC 9562, of any version it defines, or of the one `version`, 1 to 8.

**A format of a number** has a `name` alone. Most are a range, and say no more than it:

| Name                                  | What it accepts                                                             |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `int8`, `int16`, `int32`, `int64`     | Whole numbers of so many bits, one of them the sign                         |
| `uint8`, `uint16`, `uint32`, `uint64` | Whole numbers of so many bits, from 0                                       |
| `double-int`                          | Whole numbers from −9007199254740991 to 9007199254740991                    |
| `sf-integer`                          | Whole numbers of at most fifteen digits                                     |
| `sf-decimal`                          | Multiples of 0.001, from −999999999999.999 to 999999999999.999              |
| `double`                              | Every number a JavaScript number can be                                     |
| `float`, `decimal128`, `unixtime`     | No specification lists its values. Castr never guesses whether one is taken |

### D.6 Regular expressions

An expression has a `dialect`, whose one value is `ecma-262`; a `source`, the text of the expression,
which Castr moves whole (Appendix C); and `flags`, each one of `i`, `m`, `s`, `u`, `v` and `y`. A text
is tested from its start, so `y` says that the match begins there. The flags `g` and `d` change only
what is found after or beside a match. They say nothing here and are not held. No flag is given
twice, and `u` and `v` are not given together.

### D.7 What is said of a shape

None of this changes what a shape accepts, accounts for or produces. Each is optional.

- `title` and `description`: words for a person.
- `note`: words for whoever maintains the schema. No output shows a note as an annotation. JSON
  Schema's `$comment` is one.
- `more`: a link where a person can read more. A link has a `url`, which Castr never follows, an
  optional `description`, and `extensions`.
- `default`: a constant the source suggests for an absent value. It fills nothing (SPEC-P-6). The
  default that fills is `absent-becomes`.
- `examples`: constants, in the source's order. A source's one example is a list of one. An example
  that is an array is one example.
- `deprecated`: the shape is no longer to be used.
- `direction`: `read-only` or `write-only`.
- `frozen`: a program cannot change what is produced. Zod's `readonly` is this.
- `entryNames`: what a program calls the values that a `values` lists, by name, as a TypeScript enum
  does. Two names may be of one value. A string with no name here is called by itself.
- `format`: the name of a format that decides nothing of this shape. It is a name no specification of
  its source defines, or a name of a format for another kind of value, or a hint, such as `password`.
- `extensions`: keywords that no format in force defines, by name, each with its constant, whether or
  not the name starts with `x-`. A keyword that Draft 2020-12 defines is never among them.
- `discriminator`: the key that OpenAPI says tells schemas apart. It decides nothing. It holds `key`;
  `mapping`, by value of the key, a `reference` to the schema that value names; an optional
  `otherwise`, a `reference` to the schema where the key is absent or names none; and `extensions`. A
  mapping that is absent and one that is empty are one value. A value in no mapping is the name of a
  schema. That is so of every discriminator, and is not stated.
- `asXml`: D.8.
- `content`: D.9.

Where two schemas apply to one place, each keeps its own words, on its own shape. Words beside a
reference are said of the use. They never replace or join the words of what it refers to.

### D.8 How a value is written as XML

`asXml` holds a `node` and `extensions`. The node is one of five:

- `element`, and `attribute`. Each holds `named`, which may have a `name`, a `namespace` and a
  `prefix`. A name that is absent is the one the definition, the field or the list gives, and it
  follows when that is renamed.
- `text`, and `cdata`.
- `none`: no node of its own. What is inside stands in what is around it.

Where nothing is said, a reference and a list are `none` and any other shape is an `element`.
OpenAPI 3.1 and 3.2 spell this in two ways, and the model has one: `attribute: true` and
`nodeType: attribute` are the same node.

### D.9 What a string holds

`content` says what is inside a string. No string is refused for it, and Castr decodes nothing. It
holds at least one of:

- `written`: how bytes are written as text. Its `encoding` is `7bit`, `8bit`, `binary`,
  `quoted-printable`, `base64`, `base64url`, `base32`, `base32hex` or `base16`; or it is `other`, with
  the `token` that names it, in small letters. Where `written` is absent, the text is the content.
- `media`: what the content is, once decoded. Its `type` is a media type: a `type`, a `subtype`, and
  `parameters` by name. Its `shape`, which is optional, is the content read as a value. No key of the
  value that holds the string is accounted for by that shape.

### D.10 Definitions, names and references

A _resource_ is a document, or a part of one that its source gave an identifier of its own. A
_definition_ is a shape at one place in one resource.

- **What identifies a resource.** It is `identified`, `as` a URI; or it is `of no known address`. At
  most one resource of a description is the second: the document it begins in, where nothing says its
  address.
- **What identifies a definition.** Its `resource`, and its `place`: the steps that lead there
  (D.11). A name alone never identifies a definition, since two documents may each have a `Lesson`,
  and a definition may hold another of its own name.
- **A definition** holds its `id`, its `aliases`, and the shape it defines, in `is`.
- **An alias** is another name for the same definition. It is never a second definition. It is a
  `component`, the `name` one document files it under, `in` that resource; an `anchor`, a `name`
  within its own resource; or an `identifier`, a `uri` that is the same from everywhere. A name of one
  kind is never found as a name of another.
- **A resource** holds its `id`, and its `dynamicAnchors`: by name, the definition each leads to.
  They are not aliases. It may hold `vocabularies`, by identifier, whether a reader of schemas written
  in it must know each. A resource that declares none is not one that says nothing.

A `reference` holds an `edge`. An edge has one `target`, in one of three states:

- `resolved`, `to` one definition.
- `undeclared`: the source does not have the thing. The target says what it is `called`, `by` a
  `name`, or by a `reference`, the text of one.
- `ambiguous`: the text of the format gives several `candidates`.

A shape with a reference that is not resolved has no answer, and no writer writes it. A use of a named
definition is always a reference and never a copy (SPEC-PR-3). How the source spelt a reference is in
the record: two spellings of one reference are one edge.

A `reference-in-scope` is JSON Schema's `$dynamicRef`. Its target depends on how evaluation came to it
and not on where it stands. It holds an `anchor` and an `edge`. Of the resources entered on the way,
from the outermost in, the first that has that dynamic anchor gives the definition. If none has, the
edge does.

### D.11 Places

A place is a list of steps. The same steps say where a shape is inside a definition, in a refusal and
in the record. These nineteen lead through shapes:

| Step                            | Where it leads                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `named`, with a `name`          | A definition filed under that name                                             |
| `field`, with a `name`          | The value of that key                                                          |
| `position`, with an `index`     | That position of an array, or that piece of a template                         |
| `after`                         | Each item past the positions                                                   |
| `contains`                      | The test of the items that are counted                                         |
| `rest`                          | The value of each key left over                                                |
| `names`                         | The test of every key                                                          |
| `pattern`, with an `index`      | The value of each key that entry of `patterns` is for                          |
| `pattern-keys`, with an `index` | The test of the key, in that entry                                             |
| `branch`, with an `index`       | That branch                                                                    |
| `test`                          | The test of a `when`, or of a `tested`                                         |
| `then`                          | That part of a `when`                                                          |
| `otherwise`                     | That part of a `when`                                                          |
| `negated`                       | What a `not` holds                                                             |
| `over`                          | What a `rest-of` is over                                                       |
| `keys`                          | Its shape for keys                                                             |
| `items`                         | Its shape for items                                                            |
| `content`                       | What a string holds, read as a value                                           |
| `data`, with a `path`           | A schema inside data that its source does not read as one, by keys and indexes |

An index counts from 0. What is said of a shape, and a default round one, add no step: a place leads
through them.

Fifteen more lead through the parts of an API, and the half of this appendix on boundaries says what
each part is: `part`, with a `kind` and a `name`; `path`, with a `path`; `webhook`, with a `name`;
`method`, with a `method`; `parameter`, with a `name` and a `location`; `body`; `response`, with what
it is `on`; `media`, with a `range`; `each`; `encoding`; `header`, `example`, `follow` and `callback`,
each with a `name`; and `call`, with an `index`. The kinds of `part` are `path-item`, `operation`,
`parameter`, `header`, `body`, `media`, `response`, `example`, `follow`, `callback`, `scheme` and
`tag`.

### D.12 What a check holds, because no type can

The types refuse an empty list of branches, values or kinds, something said of a shape of which
something is said already, and an alternative that is not above. The rest is found by one check of the
whole description. It gives every fault it finds, each with its place. Castr runs it before anything
relies on the description.

| Fault                       | What is wrong                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `dangling`                  | A resolved reference leads to a definition that is not there                                        |
| `defined twice`             | Two shapes have one identity. A shape and a part may                                                |
| `one name for two`          | One document files two shapes under one name                                                        |
| `anchor of nothing`         | A dynamic anchor leads to a definition that is not there                                            |
| `resource not held`         | A definition or an alias is in a resource that is not there                                         |
| `required beside its field` | `required` names a key that has a field, whose presence already says it                             |
| `count below none`          | A length or a count is below 0                                                                      |
| `chosen twice`              | One value of the key of a `by-key` chooses two branches                                             |
| `names no entry`            | An entry name is of a value that the shape does not list                                            |
| `format only said`          | A format that JSON Schema defines is only said of a shape that accepts strings, where it decides    |
| `keyword only said`         | A keyword that Draft 2020-12 defines is among the extensions. Written out, it would start to decide |
| `encoding by another name`  | `other` names an encoding that has a name of its own                                                |
| `content of a range`        | A string holds a range of media types, such as `image/*`, and not one                               |
| `no media type`             | The parts of a media type are ones that no text has                                                 |

Four more are faults: a `multipleOf` or `nearMultipleOf` that is 0 or below; a precision or a length
inside a format that is below 0; a flag given twice; and `u` with `v`.

A shape that no value can satisfy has no fault. It is carried, and reported (SPEC-PR-7).

### D.13 When two descriptions mean the same

Two descriptions are equal when all they hold is equal, with the record left out. The record says what
was read and what Castr supplied, and is not meaning. References are compared by the identity they
lead to. They are never followed.

One meaning can be held in more than one way. So before a comparison each side is put in its
_canonical form_. The canonical form serves comparison and nothing else. No reader, editor or writer
uses it, because it loses the source's order. It never changes what a shape accepts, accounts for or
produces, and loses nothing that is said.

Two descriptions with one canonical form mean the same. Two with different forms may still mean the
same: the rules below are all there are, and Castr does not claim to find every sameness.

- **Order.** The branches of `all`, `some` and `one`, the branches of a `by-key` that refuses what it
  does not choose, the things in its `on`, and the flags of an expression have no order. Neither do
  the keys of an object. `first` keeps its order, and so do listed values, examples and patterns.
- **What says nothing is absent.** That is a count of at least 0, an empty list of fields, patterns or
  required keys, an empty map of extensions, a `said` with nothing in it, a part that asks nothing of
  a number or a string, and an array part that asks nothing and accounts for nothing. The `least` of
  `contains` stays, even at 0.
- **One thing, said once.** A value listed twice is listed once. A number has its one form. A required
  key that has a field makes the field required. A bound that the format of a number says is the
  format's. A shape of keys that states one expression and no more is that expression, and what it says of a
  kind other than a string is gone. An entry name
  that a string has by itself is gone, and so is an XML node that is the one unsaid.
- **Compositions.** An `all` inside an `all` of the same sort is one `all`. A branch that is `every`
  leaves an `all`, unless another branch may produce another value. A composition of one branch is that
  branch, unless the branch is or may be a default, settles its own unknown keys, or says its XML
  node. A `some` or a `one` between shapes by kind
  that share no kind is one shape by kind, unless one of them settles its own unknown keys. Pieces of text side by
  side are one, and a template that is all text is the one string.
- **Ends.** `by-kind` with all six kinds `any` is `every`. The `not` of `every` is `none`, and of
  `none` is `every`. A `tested` whose test is `every` is its shape.
- **Closures.** A `rest-of` over one shape by kind is that shape, with the closure in its own `rest`
  or `after`, unless it closes items and the array has `contains`. Only a `rest` that is
  `none` as it stands closes an object: another shape there that accepts nothing is not made into it.
- **What is said** of the one branch of a composition is said of the whole, unless the two are kept
  apart by the rule on compositions. What is said under a default is said of the default. Examples are
  one list. Two other things said under one name stay two.

An object that states no policy and the same object closed are never one.

### D.14 What the model does not hold

- A format's own way of writing a thing: that a choice was `type: [string, null]` or `anyOf`, or that
  a constant was an `enum` of one. Both are one shape.
- The text a number, a reference or a key was written as, and the order of an object's keys. The text
  of a reference, and the place of each thing, are in the record.
- A keyword that the document's own version does not define and Draft 2020-12 does, such as
  `prefixItems` in Draft-07. The record lists it as ignored, the report states it, and no shape says
  it.
- A function its author supplied (SPEC-P-2), or a value that no JSON text is (SPEC-P-5).
- What Castr decides on reading or writing. That Castr closed an object is in the record. What an
  output cannot say is in the report.
- Any answer worked out from the rest, such as what all the schemas at one place say together, or that
  no value can satisfy a shape.

## Evidence

Run on 19 December 2026 on the branch `design/model-prototype`, on the tree
`ac8faa33a2a15dfdea054f9a5fe560c28c1da93a` over the commit `9683f1cb`. The prototype's files are
under `lib/tests-picture/design/`. GAP: the commit that holds the cures named below.

### No element is missing

The list of elements is made by the compiler from the types (`elements.ts`): each type, each of its
properties, and each alternative. The same source gives the coverage map and the list of strings.

They name 917 elements, in all the files of types. This half is 21 of those files: `shape`,
`deciding`, `at-least-one`, `constant`, `exact`, `number`, `string`, `format`, `pattern`, `note`,
`link`, `extensions`, `entry-names`, `xml`, `content-encoding`, `media-range`, `definition`,
`identity`, `alias`, `edge` and `step`. They hold **391 elements**: 54 types, and their properties and
alternatives. They also hold 256 things the list does not name: the words a type lists, such as the
names of formats, and the properties of an unnamed part, such as the `least` of a `count`.

The comparison: for each of the 391 and the 256, a script looked for its name, set as code, in the
section above that states its type. What was not found was read by hand:

- the `edge` and `anchor` of the two references, which D.10 states and not D.2;
- the `shape` of a definition, which the whole description holds in `is`, the name D.10 gives;
- the four kinds of constant a key may hold, and the versions 1 to 8 of `uuid`, which are in words.

None is missing. Names of the types themselves, and the property that names an alternative, are not
part of the model's meaning and are not in the text. The faults were read against the types by hand: the
fourteen named in D.12 are those a shape, a definition or a resource can have.

To see the list, from `lib`:

```bash
pnpm exec tsx -e "import('./tests-picture/design/elements.ts').then(({ elements }) => console.log([...elements()].join('\n')))"
```

### What has been run

| Text                        | What supports it                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Every construct has a place | `coverage.e2e.test.ts`: "has one entry for every kind of the list", for the keywords, checks and fields of each format, and "names only elements the prototype has"                                                                                                                                                                                                                  |
| D.2, D.3, D.10: the answers | `official-suite/official-suite.e2e.test.ts`: the model gives the answer of JSON Schema's own tests in 2,072 of 2,364. Each of the other 292 is listed with its reason: 187 are of a format that no judge there decides, 62 of a judge that differs from the format's grammar, 16 of an older draft, 15 ask that a format decide nothing, and 12 are not read by the test's converter |
| The same, by chance         | `official-suite/random-schemas.e2e.test.ts`: schemas made by chance, 400 from each of five seeds, with references and dynamic anchors, are answered as a judge outside Castr answers them                                                                                                                                                                                            |
| What only Zod has           | `for-zod.unit.test.ts`, `zod-intersection.unit.test.ts`, `zod-joins.unit.test.ts` and `zod-cases.unit.test.ts`                                                                                                                                                                                                                                                                       |
| D.4                         | `exact.unit.test.ts`                                                                                                                                                                                                                                                                                                                                                                 |
| D.5                         | `formats.e2e.test.ts`: "two meanings of one name", "a number format", "a name that decides nothing"                                                                                                                                                                                                                                                                                  |
| D.10                        | `references.unit.test.ts`: "tells apart two definitions of one name, one inside the other", "is in the record, so two spellings of one reference are one value", "resolves to the outermost resource entered that declares the anchor"                                                                                                                                               |
| D.12                        | `root.unit.test.ts`, "a document that does not hold together says each way it does not", and the cases after it; `type-level.e2e.test.ts`, "a second form of a shape cannot be written down"                                                                                                                                                                                         |
| D.13                        | `canonical-keeps-answers.e2e.test.ts`: for 1,500 shapes made by chance, and each shape of the cases under 18 wrappers, the canonical form answers as the shape does, and is its own canonical form; `canonical.unit.test.ts`; `canonical-is-for-comparing.e2e.test.ts`                                                                                                               |
| The record is left out      | `slice/record.e2e.test.ts`: "are one in all else, so a comparison leaves the record out, and every output is the same"                                                                                                                                                                                                                                                               |

In one run, 53 files and 3,786 tests passed, the files above among them.

### What rests on no evidence yet

- The tree named above does not hold these, which the text already states: `whose` on every format of a
  string (there a shared meaning says nothing), the last four faults of D.12, and the canonical form of a whole description. There the
  canonical form is of one shape.
- 21 formats of a string have no judge in the prototype: the two of Draft-07; `idn-email`,
  `idn-hostname`, `iri` and `iri-reference`; and every one of the registry. The model holds each, and
  no run has shown what it accepts.
- Nothing finds a `some` or a `one` whose branches produce different values, or a piece of a template
  whose shape has no text. The prototype stops with an error when it meets one.
- The tests run the check of D.12. No part of the prototype that is not a test does.
- Three faults do not give the place: `dangling` gives the target alone, and `content of a range` and
  `no media type` give the media type alone. And nothing finds two resources of one identity.
- Two numbers of one value in two forms inside `extensions`, and an `other` encoding named in two
  cases, are not made one by the canonical form. A reader gives each its one form, so only a
  description made by hand can differ.

## What breaks if the owner says no

No code may assume a model that this document does not state (section 12), so no parser or writer of
the new core can start. The present code has a model fitted to OpenAPI, which SPEC-AR-1 refuses.

A no to one part costs what that part carries:

- **To `first`, `by-key`, `tested`, `template`, `absent-becomes`, `nearMultipleOf` or `unknownKeys`:**
  Castr cannot read the Zod that states it without changing its meaning. Oak's document needs none of
  them, so reading Zod is what waits.
- **To `whose`:** `email` in JSON Schema and `email` in Zod would be one format, and they accept
  different texts.
- **To identity by place:** two definitions of one name in two documents would be one, or one would be
  lost.

## The owner's words it rests on

Each is in `docs/SPECIFICATION.md`, at the clause and with the date given there.

- "Lossless means no semantic information is lost. I don't care about preserving exact format, I do
  care about preserving meaning." (SPEC-PR-1)
- "We just happened to build it for OpenAPI first, and so it was overfitted to OpenAPI shapes."
  (SPEC-AR-1)
- "We need to be able to fully describe and carry anything that can be in a closed OpenAPI
  specification." (SPEC-P-5)
- "Annotation only, but with clear warning logging to support resolution in the consuming app"
  (SPEC-P-6)
