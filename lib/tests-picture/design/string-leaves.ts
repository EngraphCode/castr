/**
 * Every place the prototype's types hold a string, found by the compiler.
 *
 * A string in the model is either free text, a name its source chose, or text in a
 * grammar some specification defines. The last kind is what the specification forbids
 * without an exception its owner approves, so each string must be listed with its
 * reason, and a string nobody listed must fail a check. This module finds them: it reads
 * every file that holds the prototype's types through the compiler and names each property
 * that can hold a string, as text itself or as the key or member of a list, set or map.
 */

import { Node, Project, type PropertySignature, type Type } from 'ts-morph';

import { addTypeFiles } from './type-files.js';

function holdsString(type: Type): boolean {
  if (type.isString()) {
    return true;
  }
  if (type.isUnion()) {
    return type.getUnionTypes().some((member) => holdsString(member));
  }
  const element = type.getArrayElementType();
  if (element !== undefined) {
    return holdsString(element);
  }
  // A set or a map of strings; a named object type is its own entry, not this one's.
  return type.getTypeArguments().some((argument) => argument.isString());
}

/** The literals a type is made of, where it is made of nothing else. */
function literalsOf(type: Type): readonly string[] {
  const members = type.isUnion() ? type.getUnionTypes() : [type];
  return members.every((member) => member.isStringLiteral())
    ? members.map((member) => String(member.getLiteralValue()))
    : [];
}

/** The literals that tell one member of a union of objects from another, if it has them. */
function variantOf(property: PropertySignature): readonly string[] {
  const literal = property.getParentIfKind(property.getParent().getKind());
  const siblings = Node.isTypeLiteral(literal) ? literal.getProperties() : [];
  return (
    siblings
      .filter((sibling) => sibling !== property)
      .map((sibling) => literalsOf(sibling.getType()))
      .find((literals) => literals.length > 0) ?? []
  );
}

/** A property's own name under those that hold it. The one that holds it is told by `variant`. */
function nameOf(property: PropertySignature, variant: readonly string[]): string {
  const holders: string[] = [];
  for (const ancestor of property.getAncestors()) {
    if (Node.isPropertySignature(ancestor)) {
      holders.unshift(ancestor.getName());
    }
    if (Node.isInterfaceDeclaration(ancestor) || Node.isTypeAliasDeclaration(ancestor)) {
      const holder = [ancestor.getName(), ...holders].join('.');
      const told = variant.length === 0 ? holder : `${holder}[${variant.join(' or ')}]`;
      return `${told}.${property.getName()}`;
    }
  }
  throw new Error(`the property ${property.getName()} is in no declaration`);
}

/** The name of a string by one literal, and only where it is straight in a named type. */
function shortNameOf(property: PropertySignature): string {
  const nested = property.getAncestors().some((ancestor) => Node.isPropertySignature(ancestor));
  const variant = variantOf(property);
  return nameOf(property, nested || variant.length !== 1 ? [] : variant);
}

/** Each string under its short name, or under its whole one where two share the short one. */
function namesOf(properties: readonly PropertySignature[]): readonly string[] {
  const short = properties.map((property) => shortNameOf(property));
  return properties.map((property, index) => {
    const name = short[index] ?? '';
    const shared = short.filter((other) => other === name).length > 1;
    return shared ? nameOf(property, variantOf(property)) : name;
  });
}

/**
 * Names every property of the prototype's types that can hold a string, sorted.
 *
 * @throws when two of them have one name, for a reason given to one would then cover both
 */
export function stringLeaves(): readonly string[] {
  const project = new Project({ compilerOptions: { strict: true } });
  const names = namesOf(
    addTypeFiles(project)
      .flatMap((file) => file.getDescendants())
      .filter((node) => Node.isPropertySignature(node))
      .filter((property) => holdsString(property.getType())),
  );
  const twice = names.filter((name, index) => names.indexOf(name) !== index);
  if (twice.length > 0) {
    throw new Error(`two strings have one name: ${twice.join(', ')}`);
  }
  return [...names].sort((left, right) => left.localeCompare(right, 'en'));
}
