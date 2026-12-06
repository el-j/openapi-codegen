import * as ts from "typescript/ast";
import tsCompat from "typescript";
import type { Import } from "../types/index.js";
import { getText } from "../utils/getText.js";

const { factory: f } = tsCompat;

interface AddImportsOptions {
  /**
   * Original sourceFile
   */
  sourceFile: ts.SourceFile;

  /**
   * List of imports to insert in the file
   */
  importsToInsert: Import[];

  /**
   * List of the existing imports (module name)
   */
  existingImports: string[];

  /**
   * Config property to add
   */
  configProperty: ts.PropertyAssignment;
}

export function updateConfig({
  sourceFile,
  existingImports,
  importsToInsert,
  configProperty,
}: AddImportsOptions) {
  // Split imports in two categories
  const { toInsert, toUpdate } = importsToInsert.reduce(
    (mem, i) => {
      if (existingImports.includes(i.module)) {
        mem.toUpdate.set(i.module, i.namedImports);
      } else {
        mem.toInsert.set(i.module, i.namedImports);
      }
      return mem;
    },
    {
      toInsert: new Map<string, string[]>(),
      toUpdate: new Map<string, string[]>(),
    }
  );

  const addImportsAndConfigProperty: (
    context: unknown
  ) => (node: ts.SourceFile) => ts.SourceFile = (context) => {
    const visit = (node: ts.Node): ts.Node => {
      node = (
        ts.visitEachChild as unknown as (
          n: ts.Node,
          v: typeof visit,
          c: unknown
        ) => ts.Node
      )(node, visit, context);

      if (
        ts.isImportDeclaration(node) &&
        toUpdate.has(getText(node.moduleSpecifier))
      ) {
        const importClauseNames: string[] = toUpdate.get(
          getText(node.moduleSpecifier)
        )!;
        node.importClause?.namedBindings?.forEachChild((child) => {
          if (
            ts.isImportSpecifier(child) &&
            !importClauseNames.includes(child.name.text)
          ) {
            importClauseNames.unshift(child.name.text);
          }
        });

        return f.createImportDeclaration(
          node.modifiers,
          f.createImportClause(
            false,
            undefined,
            f.createNamedImports(
              importClauseNames.map((i) =>
                f.createImportSpecifier(false, undefined, f.createIdentifier(i))
              )
            )
          ),
          node.moduleSpecifier
        );
      }

      if (
        ts.isExportAssignment(node) &&
        ts.isCallExpression(node.expression) &&
        ts.isIdentifier(node.expression.expression) &&
        ((node.expression.expression as unknown as Record<string, unknown>)
          .escapedText || node.expression.expression.text) === "defineConfig"
      ) {
        const prevProperties = ts.isObjectLiteralExpression(
          node.expression.arguments[0]
        )
          ? node.expression.arguments[0].properties
          : [];

        return f.updateExportAssignment(
          node,
          node.modifiers,
          f.updateCallExpression(
            node.expression,
            node.expression.expression,
            node.expression.typeArguments,
            [
              f.createObjectLiteralExpression(
                [...prevProperties, configProperty],
                true
              ),
            ]
          )
        );
      }

      return node;
    };

    return (node: ts.SourceFile) =>
      ts.visitNode(node, visit, ts.isSourceFile) as ts.SourceFile;
  };

  const {
    transformed: [sourceFileWithImports],
  } = tsCompat.transform(sourceFile, [addImportsAndConfigProperty]);

  const printer = tsCompat.createPrinter({
    newLine: tsCompat.NewLineKind.LineFeed,
    removeComments: false,
  });

  return tsCompat.createSourceFile(
    "index.ts",
    createImportStatements(toInsert) + printer.printFile(sourceFileWithImports),
    ts.ScriptTarget.ESNext
  );
}

function createImportStatements(imports: Map<string, string[]>) {
  if (imports.size === 0) return "";

  const sourceFile = tsCompat.createSourceFile(
    "index.ts",
    "",
    ts.ScriptTarget.ESNext
  );
  const printer = tsCompat.createPrinter({
    newLine: tsCompat.NewLineKind.LineFeed,
    removeComments: false,
  });

  const statements = Array.from(imports.entries()).map(
    ([module, namedImports]) =>
      f.createImportDeclaration(
        undefined,
        f.createImportClause(
          false,
          undefined,
          f.createNamedImports(
            namedImports.map((name) =>
              f.createImportSpecifier(
                false,
                undefined,
                f.createIdentifier(name)
              )
            )
          )
        ),
        f.createStringLiteral(module),
        undefined
      )
  );

  return statements
    .map((statement) =>
      printer.printNode(tsCompat.EmitHint.Unspecified, statement, sourceFile)
    )
    .join("\n");
}
