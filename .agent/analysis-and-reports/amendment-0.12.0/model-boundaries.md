# The model: an API's boundaries, its documents and its record

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: **SPEC-N-1**, the boundary half. The half that holds shapes is in `model-shapes.md`,
which is Appendix D, sections D.1 to D.14. This file holds D.15 to D.27. Identity between schemas is
stated there.

In short: everything an API description can state once and use twice is a **definition** with an
identity, and everything that uses it holds an **edge** to that definition. What the source
said beside its meaning is in a **record**, apart, and a comparison of two models leaves it out.

## New text

Ready to paste, after D.14.

> Each entry gives a type of the model by its name, what it means and what it holds. A field is
> always present unless the text says _optional_; an optional field that is absent means that
> nothing was stated, which is never the same as a stated empty value. A **map** is keyed by a
> name the source chose. A **constant** is a JSON value whose numbers are exact, and a **shape**
> says which values are accepted: both are defined with the shapes. Where a type has several
> forms, each value says which form it is, by the name given here.
>
> ### D.15 The whole
>
> **`Model`** is one description, read from one document or several. It holds:
>
> - `entry`: where it is entered. Either a `shape`, the one `at` a given identity, or an `api`,
>   with what is said of that `api`.
> - `definitions`: thirteen lists, one for each kind of thing that can be defined: `shape`, and
>   the twelve kinds of part below. A list is empty where nothing of its kind is defined.
> - `resources`: every resource that a definition is in.
> - `documents`: _optional_. The documents it was made of. Absent where there is one, and where
>   it was got is not known.
> - `record`: what was read beside the meaning.
>
> **`Part`** is a thing of an API description that can be stated once and used twice. There are
> twelve kinds: `path-item`, `operation`, `parameter`, `header`, `body`, `media` (content of one
> media type), `response`, `example`, `follow` (a link from a response to an operation),
> `callback`, `scheme` (a way to be let in) and `tag`.
>
> ### D.16 Definitions, names and edges
>
> **`Definition`** is what is filed at one place: `id`, its identity; `aliases`, its other names;
> and one of two things, never both. Either it has `is`, the shape or the part itself; or it has
> `uses`, a use of a part defined elsewhere. Only seven kinds can be filed as a use: `parameter`,
> `header`, `body`, `response`, `example`, `follow` and `scheme`. Following such a use gives the
> part with the words of the use applied; the part itself keeps its own.
>
> **`DefinitionId`** is an identity: the `resource` a definition is in, and its `place` there, a
> list of steps. It is compared by what it says. Two definitions of different kinds may have one
> identity, for an identity is looked for among the definitions of one kind.
>
> **`ResourceId`** names a document, or a part of one to which its source gave an identifier. It
> is `identified`, with the URI it is known `as`, or it is `of no known address`: the one
> document a description begins in, where nothing says its address.
>
> **`Resource`** holds its `id`; `dynamicAnchors`, a map from each dynamic anchor it declares to
> the identity of a shape; and `vocabularies`, _optional_, a map from each vocabulary it declares
> to whether a reader must know it. A resource that declares an empty set of vocabularies is not
> one that says nothing of them.
>
> **`Alias`** is another name of a definition. There are three kinds, and a text that is one kind
> is never found as another:
>
> - `component`: the `name` a document files it under, and the document it is filed `in`;
> - `anchor`: a `name` within the resource of the definition;
> - `identifier`: a `uri`, the same from everywhere.
>
> A shape may have all three. A part may have `component` alone. An operation and a tag have no
> alias: each has one name, in what it is.
>
> **`Edge`** is a reference as resolved. Every edge held by a part, by a use or by the API says the
> `kind` of part it leads to, and an edge to another kind cannot be written there. An edge inside
> a shape leads only to a shape. The `target` of an edge is in one `state`:
>
> - `resolved`, `to` one identity;
> - `undeclared`: the source declares no such thing. `called` says what the source calls it: `by`
>   a `name`, with that `name`, or by a `reference`, with that `reference`;
> - `ambiguous`, with the `candidates` it may be.
>
> How the source spelt a reference is in the record and not in the edge.
>
> **`Use`** has an `edge` to a part, and `instead`, _optional_: the words it says in place of the
> part's own, at least one, and only those its kind may replace. A use of a `response` or an
> `example` may replace `summary` and `description`. A use of a `parameter`, `header`, `body`,
> `follow` or `scheme` may replace `description` alone. A use of any other kind replaces nothing.
> Below, "a use of" a part always means this.
>
> **`Step`** is one step of a place, in the model's terms. A `name` or an `index`, counted from
> 0, is given where one is needed.
>
> - _Into a shape:_ `named` (a schema filed under a `name`), `field` (a key, by `name`),
>   `position` (an item, by `index`), `after` (the items after those), `contains`, `rest` (the
>   keys no field or pattern names), `names` (the test of each key's name), `pattern` (the value
>   of the keys one pattern matches, by `index`), `pattern-keys` (the test of such keys, by
>   `index`), `branch` (by `index`), `test`, `then`, `otherwise`, `negated`, `over` (the shape
>   that a closure is over), `keys` and `items` (what that shape does not account for), `content`
>   (what a string holds), and `data` (inside data that is not read as a schema, by a `path` of
>   keys and indexes).
> - _To a part:_ `part` (filed among its `kind` under a `name`), `path` (by its template, the
>   `path`), `webhook` (by `name`), `method` (by `method`), `parameter` (by `name` and
>   `location`), `body`, `response` (by the status it is `on`), `media` (by `range`), `each`
>   (each value of content that is a sequence), `encoding` (followed by a `field`, a `position`
>   or `after`), `header`, `example`, `follow` and `callback` (each by `name`), and `call` (a
>   request of a callback, by `index`).
>
> ### D.17 The API, its paths and its operations
>
> **`Api`** is what is said of the API as a whole: `title`, `version` (the API's own, not
> OpenAPI's), `summary` and `description` (_optional_), and:
>
> - `terms`: _optional_, the address of the terms of use;
> - `contact`: _optional_, with a `name`, a `url` and an `email`, each _optional_, and
>   `extensions`;
> - `licence`: _optional_, with a `name`, `extensions`, and how it is `held`: `as` an
>   `identifier`, its `spdx` expression; as a `url`, that `url`; or `unsaid`;
> - `more`: _optional_, a link for a person;
> - `servers`: at least one. A source that names none has one, at `/`;
> - `security`: what lets a caller in, where an operation does not say;
> - `tags`: uses of tags, in the order the source gives them;
> - `paths`: _optional_, a list. Each entry has a `path`, its template in parts, and an `item`, a
>   use of a path's item. A path of which nothing is said is here too. Paths not stated and paths
>   stated as none are two values;
> - `webhooks`: a map of uses of path items, by name. They are requests the provider may send
>   that answer no call;
> - `extensions`, `informationExtensions`, `componentsExtensions` and `pathsExtensions`: the
>   fields no format defines, kept by where they were given: on the document, beside the title,
>   among the named parts, and among the paths.
>
> **`PathItem`** is what is said of one path: `summary` and `description` (_optional_);
> `parameters`, uses of the parameters that every operation here has; `operations`, a list, each
> entry a `method` and a use of an `operation`; `servers`, _optional_; `extensions`; and `from`,
> _optional_, an edge to another path's item that this one takes in, beside what it says itself.
>
> **`Method`** is one of `get`, `put`, `post`, `delete`, `options`, `head`, `patch`, `trace` and
> `query`, or it is `other`, with the `token` exactly as it is sent.
>
> **`Operation`** holds `name`, _optional_, the source's `operationId`; `summary` and
> `description`, _optional_; `tags`, edges to tags, of which any may be undeclared; `more`,
> _optional_, a link for a person; `parameters`, uses; `body`, _optional_, a use; `responses`,
> _optional_, a list, each entry the status it is `on` and a use of a `response`;
> `responsesExtensions`, given among the responses; `callbacks`, a map of uses; `deprecated`,
> true or false; `extensions`; `security`, _optional_: absent, the API's applies; and `servers`,
> _optional_: absent, its path's apply, or else the API's.
>
> ### D.18 What carries a value
>
> **`Carrier`** is what a parameter and a header have in common: `description`, _optional_;
> `required` and `deprecated`, each true or false; what its value is `carried` by; `example`,
> _optional_, one constant given without a name; `examples`, a map of uses of examples; and
> `extensions`.
>
> **`Carried`** is `by` a `shape`, with that `shape` and how its value is `styled` as text; or by
> `media`, with the `range` that says the media type and a use of that `media`.
>
> **`Styled`** is how a value becomes text in an address, a header or a cookie. All three of its
> facts are always there: `style`, one of `matrix`, `label`, `simple`, `form`, `spaceDelimited`,
> `pipeDelimited`, `deepObject` and `cookie`; `explode`; and `reserved`, whether reserved
> characters stand as they are. Where the source leaves one unsaid, the reader fills in what the
> format's text gives, and the record says so.
>
> **`Parameter`** is a carrier with a `name`, a `location`, and `mayBeEmpty`: whether a caller may
> send it empty in place of leaving it out.
>
> **`ParameterLocation`** is `query`, `whole-query` (the query string taken as one value),
> `header`, `path` or `cookie`.
>
> **`Header`** is a carrier and nothing more. Its name is the key it is held under.
>
> ### D.19 Bodies, responses and content
>
> **`Body`** holds `description`, _optional_; `required`, true or false; `content`; and
> `extensions`.
>
> **`Response`** holds `summary` and `description`, _optional_; `headers`, a map of uses;
> `content`; `follows`, a map of uses of links; and `extensions`.
>
> **`Status`** says which responses are meant: a `code`, from 100 to 599; a `class`, whose
> `hundreds` is 1 to 5; or the `rest`, all that are not otherwise named.
>
> **`Content`** is a list. Each entry has the `range` that says its media type and a use of its
> `media`.
>
> **`MediaRange`** is a media type or a range of them, its parts apart: `type`, `subtype`, and
> `parameters`, a map. A `*` is a part left open.
>
> **`Media`** is content of one media type: `whole`, _optional_, the shape of all of it; `each`,
> _optional_, the shape of each value of content that is a sequence; `encodings`, _optional_;
> `example`, _optional_, one constant without a name; `examples`, a map of uses; and `extensions`.
>
> **`Encodings`** are how the parts of a body are written: `by` `name`, with `names`, a map of
> encodings by property; or by `position`, with `positions`, a list of them, and `after`,
> _optional_, for the parts after those.
>
> **`Encoding`** holds `styled`, _optional_, where the source states any of the three facts of a
> style; `ranges`, _optional_, at least one media type the part may be of; `headers`, a map of
> uses; `within`, _optional_, the encodings inside the part; and `extensions`. Both `styled` and
> `ranges` may be stated. In a form (`application/x-www-form-urlencoded` or
> `multipart/form-data`) a stated style holds and the ranges do not; in any other content the
> style is ignored.
>
> **`Example`** holds `summary` and `description`, _optional_, `extensions`, and a `value`, of
> which the model says how it was `given`: as `data`, a constant in `data`; as `serialised`, its
> `text`; as `elsewhere`, a `url`; as `data and serialised`; as `data and elsewhere`; as
> `nothing`, words alone; or `unsaid`, where the source does not say which of data and
> serialised its `value` is.
>
> ### D.20 Links and callbacks
>
> **`Follow`** leads from a response to an operation that may follow it: `operation`, an edge;
> `parameters`, a list, each with a `name`, a `location` (_optional_) and the `value` passed;
> `body`, _optional_, the value passed as the body; `description` and `server`, _optional_; and
> `extensions`.
>
> **`Passed`** is a value a link passes on: a `constant`, with its `value`; a `runtime` reading,
> with its `value`; or `text`, whose `parts` are texts and readings in order.
>
> **`Runtime`** is a value read while the API runs, `from` the `url`, the `method` or the
> `status`, or from a `part` of the `request` or the `response`. That part is `of` a `header`, a
> `query` or a `path`, by `name`, or of the `body`, by the `steps` of a pointer, each kept as its
> text says it.
>
> **`Callback`** holds `calls`, a list, and `extensions`. Each call has the address it is made
> `to`, as texts and runtime readings in order, and an `item`, a use of a path's item.
>
> ### D.21 Being let in, and where the API is served
>
> **`Security`** is a list of requirements, any one of which lets a caller in. A requirement is a
> list too, and all of it is needed: each entry is an edge to a `scheme` and what it `asks`,
> scopes or roles by name. An empty requirement lets a caller in with nothing. An empty list of
> requirements says that nothing is needed.
>
> **`Scheme`** holds `description`, _optional_, `deprecated`, `extensions`, and what a caller is
> let in `by`, whose `scheme` is one of:
>
> - `key`: its `name`, and its `location`, `query`, `header` or `cookie`;
> - `http`: the scheme's `name` in small letters, and `bearerFormat`, _optional_;
> - `mutual-tls`;
> - `open-id`: the address of its `discovery`;
> - `oauth2`: `metadata`, _optional_, an address; `flowsExtensions`, given among the flows; and up
>   to five flows, each _optional_: `implicit`, `password`, `clientCredentials`,
>   `authorisationCode` and `deviceAuthorisation`. Beside what every flow holds, `implicit` has an
>   address to `authorise` at; `password` and `clientCredentials` have one for a `token`;
>   `authorisationCode` has both; and `deviceAuthorisation` has one for the `device` and one for a
>   `token`.
>
> **`Flow`** holds `scopes`, a map from a scope to words about it; `refresh`, _optional_, an
> address; and `extensions`.
>
> **`Server`** holds `address`, its template in parts; `name` and `description`, _optional_;
> `variables`, a map; and `extensions`. A variable has a `default`; `allowed`, _optional_, at least
> one value it may take; `description`, _optional_; and `extensions`.
>
> **`TemplatePart`** is a `part` of a templated address: a `text`, with that `text`, or a
> `variable`, with its `name`.
>
> ### D.22 What is said for a person
>
> **`Tag`** holds its `name`, `summary` and `description` (_optional_), `more` (_optional_, a
> link), `parent` (_optional_, an edge to a tag), `kind` (_optional_) and `extensions`.
>
> **`Link`** is an address for a person to follow: `url`, `description` (_optional_) and
> `extensions`. Castr never follows it.
>
> **`Words`** are a `summary` and a `description`, each _optional_.
>
> **`Extensions`** is a map of constants: the fields a source adds that no format defines.
>
> ### D.23 Documents
>
> **`Documents`** says how a description was `made`:
>
> - `of one`: its `entry` is the document, and the address it was got `from` is known;
> - `of several`: its `entry`, where the description begins, and `others`, at least one. The paths
>   of the entry alone are addresses of the API.
>
> Each document has the resource it `is`, and `from`, _optional_ where there are several. What it
> is identifies it, and references are completed from that. Where it was got locates it, and the
> relative address of a server is completed from that. A document that is not the entry also has
> `says`, _optional_: what it says of an API as a whole. Its paths are there to be referred to, and
> are no paths of the API described.
>
> ### D.24 The record
>
> **`Record`** is what was read beside the meaning. Two models equal in all else are one value,
> whatever their records say, so a comparison leaves the record out. A writer may use it to say a
> thing as its source did, and never to say another thing. It holds seven lists:
>
> - `written`: how the source spelt each reference: the definition it is `in`, the one it leads
>   `to`, and the text it was written `as`.
> - `places`: where the source has each `thing`. A `part` has the identity it is `in` and its
>   `place`; an identity with no steps is the document itself. A `shape` has the identity it is
>   `in`, the `steps` to it within that definition, and its `place`. What an edit made, or Castr
>   supplied, is not here.
> - `closed`: each object that Castr closed because its source states no policy on unknown keys:
>   the definition it is `in`, and the `steps` to it. An object left as it stood is not here, for
>   the model still says that its policy is unstated.
> - `unsaid`: each fact the source left unsaid and the reader filled in. It is `of` a definition;
>   the `fact` is `servers`, `required`, `deprecated`, `may-be-empty`, `style`, `explode` or
>   `reserved`; and it comes `from` `the text` of the format, or from `another fact of the part`.
> - `ignored`: each thing the source states that its format has a reader ignore: its `name`, its
>   `place` and `why`. There are six reasons: a parameter in a header that other fields describe
>   (`Accept`, `Content-Type`, `Authorization`); a response's `Content-Type` header, and an
>   encoding's, which the content describes; a field beside a reference; a field that does not
>   apply to a part carried in that place; and a keyword that the version of its document does not
>   define. None of them is said of a part or a shape, where a writer would give it a meaning.
> - `unsettled`: _optional_, at least one construct whose effect the format leaves to its reader,
>   and which the rest of the model cannot show. It is `of` a definition, and the `construct` is
>   one of four: `a document that is a part alone`; `a name used outside the entry`;
>   `one value read as two kinds`; `a choice by what is a name and an address`. The model holds it
>   as stated and chooses no meaning.
> - `versions`: _optional_, at least one. The version of OpenAPI that each document says it is in:
>   the resource it is `of`, and what it `is`.
>
> **`Version`** is three whole numbers, `major`, `minor` and `patch`, and a `label`, _optional_.
>
> **`Place`** is a place in a source: its `steps`, the decoded tokens of a JSON Pointer, none being
> the root; and `where`, its `line` and `column` counted from 1, or `given as a value` where the
> source was no text.
>
> ### D.25 What is worked out and never stored
>
> The model says each thing once, where its source says it. What is in force at one operation is
> worked out:
>
> - _Parameters:_ its path's, each replaced by the operation's own of the same name and location,
>   then the rest of the operation's own.
> - _Security:_ the operation's own, else the API's.
> - _Servers:_ the operation's own, else its path's, else the API's.
> - _A path's item that takes in another:_ what either says. Where both give one field, OpenAPI
>   defines no meaning. The model keeps both, the item's own is used, and the field can be listed.
>
> ### D.26 When a model does not hold together
>
> The types refuse most of what has no meaning. One check finds the rest, and an entry point gives
> no model that has a fault (SPEC-S-2). The faults of this half are:
>
> | Fault                                                                                 | What is wrong                                                                                                                  |
> | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
> | `dangling`                                                                            | An edge, or the entry, leads to nothing of its kind. An undeclared or ambiguous edge is not a fault: it says so itself         |
> | `defined twice`                                                                       | Two definitions of one kind have one identity                                                                                  |
> | `one name for two`                                                                    | One document files two things of one kind under one name                                                                       |
> | `only another name`                                                                   | A definition is a use with no words of its own. That is an alias                                                               |
> | `use of itself`                                                                       | Uses lead round to the first, so there is no part                                                                              |
> | `anchor of nothing`                                                                   | A dynamic anchor is at no shape                                                                                                |
> | `resource not held`                                                                   | A definition, an alias, a document or a version names a resource the model does not hold                                       |
> | `one document twice`, `two versions`                                                  | A document is listed twice, or is given two versions                                                                           |
> | `no path`, `no address`, `no media type`                                              | The parts of a path, of a server's address or of a media type are ones that no text has                                        |
> | `nothing beside another item`, `takes itself in`                                      | A path's item only takes in another, where a use says the same; or takes itself in, at once or by way of others                |
> | `fields of no paths`, `fields of no responses`                                        | Extensions are given among paths, or responses, that are not stated                                                            |
> | `an example beside named ones`                                                        | A parameter, a header or content has both `example` and `examples`                                                             |
> | `method by another name`, `scheme by another name`                                    | A method the formats name is held as `other`; or an HTTP scheme's name has a capital letter                                    |
> | `one method twice`, `one status twice`, `one media type twice`, `one parameter twice` | One list has two entries for one method, status or media type, or two parameters of one name and location                      |
> | `name of another operation`                                                           | Two operations have one name                                                                                                   |
> | `whole query by style`, `query beside the whole query`                                | The whole query is carried by a shape and a style; or an operation has another parameter of the query beside it                |
> | `not required in a path`, `empty outside the query`                                   | A parameter in a path is not required; or one outside the query may be empty                                                   |
> | `style of another place`                                                              | A style that its place does not have. A part of a body has the styles of the query                                             |
> | `its own parent`                                                                      | A tag stands under itself, at once or by way of others                                                                         |
> | `server default not allowed`, `server variable not described`                         | A variable's default is not among its allowed values; or an address has a variable that is not described                       |
> | `a reading held as text`, `text in pieces`                                            | Text that is read at run time is held as a constant or plain text; or text between two readings is empty, or in several pieces |
> | A name against its place                                                              | A place and the part filed there both give a name, and the two differ                                                          |
> | One path twice                                                                        | An API has two entries for one path                                                                                            |
> | One scheme twice                                                                      | One requirement names one scheme twice                                                                                         |
> | Headers alike but for case                                                            | Two headers of one part have one name by HTTP's rule                                                                           |
> | A defined field among `extensions`                                                    | It has a place of its own in the model, and there it means something                                                           |
>
> The styles a place has are `matrix`, `label` and `simple` in a path; `form`, `spaceDelimited`,
> `pipeDelimited` and `deepObject` in the query; `simple` in a header; `form` and `cookie` in a
> cookie.
>
> Five rules more are part of what a model means. Reading holds to all five. No check finds a break
> of them in a model made another way, and one is owed:
>
> 1. A path begins with `/`.
> 2. No two paths are alike but for the names of their variables.
> 3. Each variable of a path has a parameter in the path, for each operation there, and each
>    parameter in the path has a variable.
> 4. Responses that are stated are at least one.
> 5. The API's `servers` are at least one.
>
> ### D.27 What is deliberately not in the model
>
> - The source's spacing, order of keys and spelling. Only what the record lists is kept.
> - The text of a path, a server's address or a media type. The parts are held, and have one
>   printed form.
> - Beside a fact, whether it was stated or filled in. The fact is the same, and the record says
>   which.
> - Anything worked out from the rest, as above.
> - What is found at an address. Castr follows none.
>
> **Tool definitions.** Section 3 counts a tool as a boundary, and section 11 leaves building MCP
> tools to the consumer. The model holds what an operation states of a tool: its name (`name`), its
> title (`summary`), its `description`, and the shapes that its input and output schemas are
> written from. Four parts of a tool have no place: `icons`, `annotations`, `execution` and
> `_meta`. The consumer supplies them. An HTTP method suggests a hint such as "read only" and does
> not state one, so Castr derives none. A tool that is no HTTP operation has no place at all.
>
> The room left for both is the list of kinds of part. A tool would be a thirteenth kind, with its
> own name, its shapes and these four fields, and the kinds that are there would stay as they are.
> Adding it is an amendment.

## What it replaces

In section 12, this item is removed, and the two halves of Appendix D answer it together:

> - **SPEC-N-1** The model's concrete structure, including how it carries reference identity
>   and evaluation that is not local to one node.

Nothing else. SPEC-AR-1 and SPEC-AR-2 keep their text.

## Where the prototype and this text differ

The text describes the model as the changes now under way leave it. At the tree named below:

- **One family.** The types are written twice, once with edges that do not say their kind and once
  with edges that do. The text has the one family that replaces them. No meaning differs.
- **The last five rows of the table of faults** have no check there and no name yet. They are
  given by meaning; the names come from the code. `one parameter twice` is written and not yet
  committed.
- **`ignored`.** The reader fills it, for two of the six reasons, and the type of the model's record
  does not have it. The cure is written and not yet committed. An entry's place does not say which
  document it is in, which will matter once there are several.
- **`unsettled` and `written`.** The types hold them, and no reader fills them.
- **`servers`.** The type allows an empty list for the API. A list of at least one would let the
  compiler hold rule 5.

Joins for the final text:

- SPEC-R-2 calls a source place's tokens `pointer`, and this text, as the prototype, calls them
  `steps`. One name should be used.
- Definitions, names, edges and steps are in both halves: D.10 and D.11 say them of shapes, and D.16
  of every kind. They agree in meaning. D.16 is the wider and can stand for both.
- Five faults are in both D.12 and D.26: `dangling`, `defined twice`, `one name for two`,
  `anchor of nothing` and `resource not held`. One table should hold them.

## Evidence

Test names are under `lib/tests-picture/design/` on the branch `design/model-prototype`, at tree
`ac8faa33a2a15dfdea054f9a5fe560c28c1da93a`. The 16 test files that bear on this half were run there
on 19 December 2026: 2,601 tests passed and none failed.

**No element is missing, by name.** The list was drawn by the compiler with the prototype's own
`addTypeFiles` and `elements()`, run at the tree above, and never by hand. Of 917 elements, 252 are in
the twelve files of the shapes' half and are for `model-shapes.md`. The other 665 are in 69
types of this half, its faults and helper types, and the second writing of types that "One family" names. A
script then compared the 69 types with the text: each field and each stated word, at any depth,
must stand in code form in the entry for its own type. Of 431 names, 406 do. The other 25 are 8
that only say which form a value has or hold it, 15 of the types that the one family replaces, and
2 reasons of `ignored` that the text gives in plainer words. All 33 faults of this half are named.
With `mayBeEmpty` taken out of the text, the script named it. It shows that a name is there, and
not that the words about it are right.

| Claim                                                   | Test                                                                                                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Every construct of the formats has a place in the model | `coverage.e2e.test.ts`; `stated-by.e2e.test.ts` finds 153 elements that only OpenAPI states                                                  |
| A fact added to the model is seen by what reads it      | `no-fact-lost.e2e.test.ts`, "a fact added to the model"                                                                                      |
| Faults are found                                        | `boundary-faults.unit.test.ts`; `root.unit.test.ts`, "a document that does not hold together says each way it does not"                      |
| An edge of the wrong kind does not compile, in a part   | `root.unit.test.ts`, "an edge of the wrong target kind does not compile"                                                                     |
| Identity, names and spelling                            | `references.unit.test.ts`, "is in the record, so two spellings of one reference are one value"; `names.unit.test.ts`                         |
| A definition that is a use                              | `names.unit.test.ts`, "a component that is a use of another, with words of its own"                                                          |
| What is in force at an operation                        | `boundaries.unit.test.ts`, "what is in force at a boundary"                                                                                  |
| Several documents                                       | `documents.unit.test.ts`, "a description of several documents", on a model written by hand: no reader makes one, and every writer refuses it |
| Every place is recorded                                 | `slice/record.e2e.test.ts`, "where each thing of Oak’s document came from": each shape and each part has its place                           |
| The record is no part of the meaning                    | The same file, "are one in all else, so a comparison leaves the record out, and every output is the same"                                    |
| What a format has ignored is named                      | `slice/openapi-says.unit.test.ts`, "what OpenAPI says is ignored"                                                                            |
| What is unsettled                                       | `unsettled.unit.test.ts`, on a model written by hand                                                                                         |
| The place of each part of a tool                        | `slice/mcp-room.e2e.test.ts`, "is said for every part the SDK’s schema has": nine parts, five held and four with no place                    |

**Not shown by anything run:**

- The five rules, and the five faults given by meaning. Models written by hand were given to the
  check at this tree, one that breaks each rule, and for the faults one for a path twice, headers
  alike but for case, and a name against its place. It found nothing in any of them.
- Reading webhooks, callbacks, links, cookies, OAuth, encodings, named parameters and bodies,
  extensions, or a second document. The types hold them; the reader refuses them as
  `NOT-YET-BUILT`.
- A tool as a kind of part. That the other kinds would stay as they are is read from the types.

## If the answer is no

The rows of Appendix B, the public `Model` type (SPEC-S-5), the report's places (SPEC-R-2) and the
endpoint definitions (SPEC-E-1) all rest on this structure, and no product code may assume a model
that is not approved. If only the record is refused, Castr cannot say where a thing came from or
which objects it closed, which SPEC-P-1 and SPEC-R-2 ask for. If only the several documents are
refused, a description that is in several files stays refused, and the change that adds them later
is an amendment to the model.

## The owner's words it rests on

- "We just happened to build it for OpenAPI first, and so it was overfitted to OpenAPI shapes."
  (21 September 2026, SPEC-AR-1.)
- "Castr is about schemas for data transmission and reception, not just any description of shape"
  (19 December 2026).
