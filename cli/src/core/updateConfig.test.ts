import { describe, expect, it } from "vite-plus/test";
import * as ts from "typescript/ast";
import tsCompat from "typescript";
import { updateConfig } from "./updateConfig.js";

describe("updateConfig", () => {
  const configProperty = tsCompat.factory.createPropertyAssignment(
    "test",
    tsCompat.factory.createObjectLiteralExpression([], false)
  );

  it("should add import statement if not already existing", () => {
    const sourceText = `import { defineConfig } from "@openapi-codegen/cli";

    // This comment should stay
    export default defineConfig({})`;
    const sourceFile = tsCompat.createSourceFile(
      "openapi-codegen.config.ts",
      sourceText,
      ts.ScriptTarget.Latest
    );

    const transformedSourceFile = updateConfig({
      sourceFile,
      existingImports: ["@openapi-codegen/cli"],
      importsToInsert: [
        {
          namedImports: ["generateReactQueryComponents", "generateSchemaTypes"],
          module: "@openapi-codegen/typescript",
        },
      ],
      configProperty,
    });

    expect(printer.printFile(transformedSourceFile)).toMatchInlineSnapshot(`
     "import { generateReactQueryComponents, generateSchemaTypes } from "@openapi-codegen/typescript";
     import { defineConfig } from "@openapi-codegen/cli";
     // This comment should stay
     export default defineConfig({
         test: {}
     });
     "
    `);
  });

  it("should update import statement if already existing", () => {
    const sourceText = `import { defineConfig } from "@openapi-codegen/cli";
    import { renameComponent } from "@openapi-codegen/typescript";

    export default defineConfig({
      plop: {}
    })`;
    const sourceFile = tsCompat.createSourceFile(
      "openapi-codegen.config.ts",
      sourceText,
      ts.ScriptTarget.Latest
    );

    const transformedSourceFile = updateConfig({
      sourceFile,
      existingImports: ["@openapi-codegen/cli", "@openapi-codegen/typescript"],
      importsToInsert: [
        {
          namedImports: ["generateReactQueryComponents", "generateSchemaTypes"],
          module: "@openapi-codegen/typescript",
        },
      ],
      configProperty,
    });

    expect(printer.printFile(transformedSourceFile)).toMatchInlineSnapshot(`
     "import { defineConfig } from "@openapi-codegen/cli";
     import { renameComponent, generateReactQueryComponents, generateSchemaTypes } from "@openapi-codegen/typescript";
     export default defineConfig({
         plop: {},
         test: {}
     });
     "
    `);
  });

  it("should not create duplicates imports", () => {
    const sourceText = `import { defineConfig } from "@openapi-codegen/cli";
    import { renameComponent, generateReactQueryComponents } from "@openapi-codegen/typescript";

    export default defineConfig({})`;
    const sourceFile = tsCompat.createSourceFile(
      "openapi-codegen.config.ts",
      sourceText,
      ts.ScriptTarget.Latest
    );

    const transformedSourceFile = updateConfig({
      sourceFile,
      existingImports: ["@openapi-codegen/cli", "@openapi-codegen/typescript"],
      importsToInsert: [
        {
          namedImports: ["generateReactQueryComponents", "generateSchemaTypes"],
          module: "@openapi-codegen/typescript",
        },
      ],
      configProperty,
    });

    expect(printer.printFile(transformedSourceFile)).toMatchInlineSnapshot(`
     "import { defineConfig } from "@openapi-codegen/cli";
     import { renameComponent, generateReactQueryComponents, generateSchemaTypes } from "@openapi-codegen/typescript";
     export default defineConfig({
         test: {}
     });
     "
    `);
  });
});

// Helpers
const printer = tsCompat.createPrinter({
  newLine: tsCompat.NewLineKind.LineFeed,
  removeComments: false,
});
