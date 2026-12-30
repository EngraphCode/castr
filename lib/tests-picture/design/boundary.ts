/**
 * A prototype of the model's structure: the half that holds an API's boundaries.
 *
 * A boundary is where a value crosses: a request or a response of one operation at one
 * path. This half holds what an API description says of them. It is written against the
 * objects and fields the OpenAPI definitions declare and against what the specification's
 * text adds, and it names nothing in OpenAPI's vocabulary where the thing has a name of
 * its own.
 *
 * Everything here that a description can state once and use twice is a part with an
 * identity, and everything that uses one holds an edge to it. Nothing in `src` reads
 * this.
 *
 * This file is a door: the types themselves are under `types/`, one concept a file, and
 * the checks read every file there.
 */

export type { Api, ApiPath } from './types/api.js';
export type { Body } from './types/body.js';
export type { Boundaries } from './types/boundaries.js';
export type { Carried } from './types/carried.js';
export type { Header } from './types/header.js';
export type { ContentEntry, Media } from './types/media.js';
export type { Operation } from './types/operation.js';
export type { Parameter } from './types/parameter.js';
export type { Part } from './types/part.js';
export type { PathItem } from './types/path-item.js';
export type { Response } from './types/response.js';
export type { Security } from './types/security.js';
export type { Server } from './types/server.js';
export type { Use } from './types/use.js';
