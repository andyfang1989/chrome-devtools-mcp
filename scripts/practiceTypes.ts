// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import ts from 'typescript';

// The standalone mirror lacks generated modules from DevTools Frontend.
// Report diagnostics for the exercise files using the repository's options.
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
if (config.error) {
  throw new Error(
    ts.flattenDiagnosticMessageText(config.error.messageText, '\n'),
  );
}
const {options, errors} = ts.convertCompilerOptionsFromJson(
  config.config.compilerOptions,
  process.cwd(),
);
const files = process.argv.slice(2);
const program = ts.createProgram(files, {...options, strict: true});
const diagnostics = [...errors];
for (const file of files) {
  const source = program.getSourceFile(file);
  if (!source) {
    throw new Error(`Cannot load ${file}`);
  }
  diagnostics.push(
    ...program.getSyntacticDiagnostics(source),
    ...program.getSemanticDiagnostics(source),
    ...program.getDeclarationDiagnostics(source),
  );
}
if (diagnostics.length) {
  console.error(
    ts.formatDiagnostics(diagnostics, {
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getCanonicalFileName: name => name,
      getNewLine: () => ts.sys.newLine,
    }),
  );
  process.exitCode = 1;
} else {
  console.log(`TypeScript checked ${files.length} exercise files.`);
}
