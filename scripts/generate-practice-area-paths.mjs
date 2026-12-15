import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(
  "src/data/practiceAreaPages.ts", "utf8"
);

const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022
  }
}).outputText;

const result = {};

vm.runInNewContext(compiled, {
  exports: result,
  module: { exports: result }
}, { timeout: 5000 });

const paths = Array.from(
  result.practiceAreaPages ?? [],
  page => page.path
);

if (
  paths.length === 0 ||
  paths.some(value =>
    typeof value !== "string" ||
    !value.startsWith("/")
  ) ||
  new Set(paths).size !== paths.length
) {
  throw new Error("Invalid practice-area route inventory.");
}

fs.writeFileSync(
  "src/data/practiceAreaPaths.ts",
  "// Generated from practiceAreaPages.ts. Do not edit manually.\n" +
  "export const practiceAreaPaths: string[] = " +
  JSON.stringify(paths, null, 2) +
  ";\n"
);

console.log("Generated " + paths.length + " practice-area route addresses");
