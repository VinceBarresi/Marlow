import assert from "node:assert/strict";
import test from "node:test";
import { stripUnusedImports, unusedImportNames } from "./lint.ts";

test("stripUnusedImports removes one named import and keeps the rest", () => {
  const source = 'import { expect, test } from "@playwright/test";\n';
  assert.equal(
    stripUnusedImports(source, ["expect"]),
    'import { test } from "@playwright/test";\n',
  );
});

test("stripUnusedImports drops an import whose only binding is unused", () => {
  const source =
    'import { expect } from "@playwright/test";\nimport { test } from "@playwright/test";\n';
  assert.equal(
    stripUnusedImports(source, ["expect"]),
    'import { test } from "@playwright/test";\n',
  );
});

test("stripUnusedImports removes a default or namespace binding", () => {
  assert.equal(stripUnusedImports('import expect from "pkg";\n', ["expect"]), "");
  assert.equal(stripUnusedImports('import * as expect from "pkg";\n', ["expect"]), "");
  assert.equal(
    stripUnusedImports('import expect, { test } from "pkg";\n', ["expect"]),
    'import { test } from "pkg";\n',
  );
});

test("stripUnusedImports rewrites a multiline named import", () => {
  const source = 'import {\n  expect,\n  test,\n} from "@playwright/test";\n';
  assert.equal(
    stripUnusedImports(source, ["expect"]),
    'import { test } from "@playwright/test";\n',
  );
});

test("stripUnusedImports leaves imports that do not use the unused name", () => {
  const source = 'import {\n  loginAsCustomer,\n} from "../support/login";\n';
  assert.equal(stripUnusedImports(source, ["expect"]), source);
});

test("stripUnusedImports leaves locals that are not imports", () => {
  const source = "const expect = 1;\n";
  assert.equal(stripUnusedImports(source, ["expect"]), source);
});

test("unusedImportNames ignores unused locals that are not imports", () => {
  const source = 'import { expect, test } from "@playwright/test";\nconst value = 1;\n';
  assert.deepEqual(
    unusedImportNames(source, [
      {
        ruleId: "@typescript-eslint/no-unused-vars",
        message: "'expect' is defined but never used.",
        line: 1,
      },
      {
        ruleId: "@typescript-eslint/no-unused-vars",
        message: "'value' is defined but never used.",
        line: 2,
      },
    ]),
    ["expect"],
  );
});
