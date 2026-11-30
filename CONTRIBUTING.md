# Contributing

## Documentation

The documentation source lives with the library. JSDoc in `src` supplies the API reference and Markdown in `docs` supplies the guides.

```sh
npm ci
npm run docs
```

Open `docs-site/index.html` after the build. The output directory is generated and ignored by Git. On PowerShell, use `npm.cmd` if execution policy blocks the npm PowerShell wrapper.

`typedoc.json` expands the source modules, including base classes and types referenced by the package API. The supported package API is exported from `canvas-toolkit-lib`. Internal source modules are not application import paths.

The generator excludes `@internal` and private declarations, keeps inherited members visible and groups members tagged `@group Signals`. A small plugin removes unused-parameter underscores from rendered parameter names. The TypeScript source signatures remain intact.

For a stricter build, run the generator with warnings treated as errors.

```sh
npm run docs -- --treatWarningsAsErrors
```

Public signature types and extension bases must be importable from the package entry point. No TypeDoc exclusions are used to excuse missing public type exports.

When documenting an API, verify defaults and behavior against its implementation and callers. Describe arguments, units, invalid input, return values, ownership, signals and effects on focus or undo history where relevant. Add short examples for operations whose call order matters.

Inherited event handlers use the base contract unless the subclass adds a distinct guarantee. Internal event-forwarding hooks should be tagged `@internal`. A private implementation statement such as a loop or condition does not need JSDoc.

The CI workflow runs `npm run docs:check`. This audits exported declarations with the TypeScript syntax tree and builds documentation with warnings treated as errors. It checks missing summaries, known boilerplate and signal grouping without counting comments inside function bodies. The generated JSON is then checked for inherited `CPushButton.clicked`, its Signals group, excluded internal hooks, rendered parameter names and inclusion of every configured guide. A clean report is a regression check, not proof that every description is accurate; read descriptions against the implementation.

```sh
npm run docs:check
node tools/audit-docs.mjs docs-site/audit.json
```

The older Python audit is retained for comparisons. It uses text heuristics and can count implementation comments as members. Prefer the syntax-tree audit for CI. Publishing is separate from building: upload the contents of `docs-site` to the documentation host after a successful check.

### API examples

`npm run docs:examples` compiles every TypeScript block in source `@example` tags as a separate module against `src/index.ts`, using the project strict compiler options. The check injects no imports, variables or callbacks. Include imports from `canvas-toolkit-lib` and declare context explicitly, for example as typed parameters of a factory function. Creating widgets at runtime still requires an existing `CApplication`.

Use small examples that demonstrate setup order, signals and failure handling where relevant. The checker validates types, not runtime behavior or network responses. The complete TypeScript examples in Signals and slots and Model/View are checked by the same command. Contextual fragments in the other conceptual guides remain outside this check.

## Checking the package API

Run `npm run test:package` after changing exports or public signatures. The check builds and packs the library, verifies that named public signature types are exported, installs the archive into a temporary consumer, and compiles `tests/public-api-consumer.mts` with strict TypeScript settings and library declaration checking enabled. Runtime imports are checked separately. No package is published by this command.

Implementation classes such as the shared animation driver and list/grid rendering helpers remain outside the package entry point and are marked internal in the reference. Export additions should represent supported application or extension APIs, rather than every source symbol.
