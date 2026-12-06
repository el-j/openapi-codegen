import { LanguageVariant, SyntaxKind, createScanner } from "typescript/ast";

/**
 * Determines whether the given text parses as a standalone identifier.
 * This is not a guarantee that it works in every context. The property name in PropertyAccessExpressions for example allows reserved words.
 * Depending on the context it could be parsed as contextual keyword or TypeScript keyword.
 *
 * @see https://github.com/ajafff/tsutils/blob/03b4df15d14702f9c7a128ac3fae77171778d613/util/util.ts#L642
 */
export const isValidIdentifier = (text: string) => {
  if (text.length === 0) return false;

  const scanner = createScanner(false, LanguageVariant.Standard, text);
  const token = scanner.scan();
  if (
    token !== SyntaxKind.Identifier &&
    !(scanner.isIdentifier() && !scanner.isReservedWord())
  ) {
    return false;
  }

  const end = scanner.getTokenStart() + scanner.getTokenText().length;
  return end === text.length;
};
