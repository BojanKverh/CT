/** Verify that public declaration signatures can be named through the package entry point. */
import ts from "typescript";
import { resolve, sep } from "node:path";

const root = resolve("dist");
const entry = resolve(root, "index.d.ts");
const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true
});
const checker = program.getTypeChecker();
const source = program.getSourceFile(entry);
if (!source) throw new Error("Build the library before checking its public API");
const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(source));
const unalias = symbol => symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
const symbols = new Set(exported.map(unalias));
const issues = new Set();
const internal = node => ts.getJSDocTags(node).some(tag => tag.tagName.text === "internal");

function inspect(node, owner) {
    if (internal(node) || node.modifiers?.some(m => m.kind === ts.SyntaxKind.PrivateKeyword)
        || node.name && ts.isPrivateIdentifier(node.name)) return;
    const name = ts.isTypeReferenceNode(node) ? node.typeName
        : ts.isExpressionWithTypeArguments(node) ? node.expression
        : ts.isTypeQueryNode(node) ? node.exprName
        : ts.isImportTypeNode(node) ? node.qualifier : undefined;
    if (name) {
        const symbol = checker.getSymbolAtLocation(name);
        if (symbol) {
            const target = unalias(symbol);
            const declaration = target.declarations?.find(d => ts.isClassDeclaration(d)
                || ts.isInterfaceDeclaration(d) || ts.isEnumDeclaration(d) || ts.isTypeAliasDeclaration(d));
            if (declaration && resolve(declaration.getSourceFile().fileName).startsWith(root + sep)
                && !symbols.has(target)) {
                issues.add(`${owner} references ${target.name}, which is not exported by the package`);
            }
        }
    }
    ts.forEachChild(node, child => inspect(child, owner));
}
for (const symbol of exported) {
    const target = unalias(symbol);
    for (const declaration of target.declarations ?? []) {
        if (internal(declaration)) issues.add(`${symbol.name} exposes an @internal declaration`);
        inspect(declaration, symbol.name);
    }
}
for (const issue of issues) console.error(issue);
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n"
}));
console.log(`${exported.length} package exports checked; ${issues.size} API issues and ${diagnostics.length} declaration errors.`);
if (issues.size || diagnostics.length) process.exitCode = 1;
