import { it, describe, expect } from "vite-plus/test";
import { omit } from "lodash-es";
import * as ts from "typescript/ast";
import * as factory from "typescript/ast/factory";
import { OperationObject } from "openapi3-ts/oas30";

import { petstore } from "../fixtures/petstore.js";
import { getOperationTypes } from "./getOperationTypes.js";
import { print } from "../testUtils.js";

describe("getOperationTypes", () => {
  it("should generate a variable type (with extra props)", () => {
    const output = getOperationTypes({
      operationId: "listPet",
      operation: petstore.paths["/pets"].get as OperationObject,
      openAPIDocument: petstore,
      printNodes: () => "",
      variablesExtraPropsType: factory.createTypeReferenceNode(
        factory.createIdentifier("ExtraProps")
      ),
    });

    expect(print(output.declarationNodes[3])).toMatchInlineSnapshot(`
      "export type ListPetVariables = {
          queryParams?: ListPetQueryParams;
      } & ExtraProps;"
    `);
  });

  it("should generate a variable type (without extra props)", () => {
    const output = getOperationTypes({
      operationId: "listPet",
      operation: petstore.paths["/pets"].get as OperationObject,
      openAPIDocument: petstore,
      printNodes: () => "",
      variablesExtraPropsType: factory.createKeywordTypeNode(
        ts.SyntaxKind.VoidKeyword
      ),
    });

    expect(print(output.declarationNodes[3])).toMatchInlineSnapshot(`
      "export type ListPetVariables = {
          queryParams?: ListPetQueryParams;
      };"
    `);
  });

  it("should generate a variable type (with extra props only)", () => {
    const output = getOperationTypes({
      operationId: "listPet",
      operation: omit(
        petstore.paths["/pets"].get,
        "parameters"
      ) as OperationObject,
      openAPIDocument: petstore,
      printNodes: () => "",
      variablesExtraPropsType: factory.createTypeReferenceNode(
        factory.createIdentifier("ExtraProps")
      ),
    });

    expect(print(output.declarationNodes[2])).toMatchInlineSnapshot(
      `"export type ListPetVariables = ExtraProps;"`
    );
  });

  it("should generate a variable type (void)", () => {
    const output = getOperationTypes({
      operationId: "listPet",
      operation: omit(
        petstore.paths["/pets"].get,
        "parameters"
      ) as OperationObject,
      openAPIDocument: petstore,
      printNodes: () => "",
      variablesExtraPropsType: factory.createKeywordTypeNode(
        ts.SyntaxKind.VoidKeyword
      ),
    });

    expect(output.declarationNodes.length).toBe(2);
  });
});
