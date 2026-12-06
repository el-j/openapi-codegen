import * as f from "typescript/ast/factory";
import type { EntityName, TypeNode } from "typescript/ast";

export const createTypeReference = (
  name: string,
  typeArguments?: readonly TypeNode[]
) => {
  const [first, ...rest] = name.split(".");
  let typeName: EntityName = f.createIdentifier(first);

  for (const part of rest) {
    typeName = f.createQualifiedName(typeName, f.createIdentifier(part));
  }

  return f.createTypeReferenceNode(typeName, typeArguments);
};
