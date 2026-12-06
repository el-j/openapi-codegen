import * as ts from "typescript/ast";
import tsCompat from "./typescript.js";

const sourceFile = tsCompat.createSourceFile(
  "index.ts",
  "",
  ts.ScriptTarget.Latest
);

const printer = tsCompat.createPrinter({
  newLine: tsCompat.NewLineKind.LineFeed,
  removeComments: false,
});

/**
 * Print a typescript node
 */
export const print = (node: ts.Node) =>
  printer.printNode(tsCompat.EmitHint.Unspecified, node, sourceFile);

/**
 * Create a mock (like `vi.fn()`) with embedded prettier step.
 */
export const createWriteFileMock = () => {
  const calls: [string, string][] = [];
  async function fn(file: string, data: string) {
    const oxfmt = await import("oxfmt");
    const formattedFile = await oxfmt.format(file, data, {
      trailingComma: "es5",
    });
    calls.push([file, formattedFile.code]);
  }

  fn.mock = { calls };

  return fn;
};
