import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const npm = process.env.npm_execpath;
assert.ok(npm, "Run this check with npm run test:package.");

const temporaryRoot = realpathSync(tmpdir());
const consumer = realpathSync(mkdtempSync(join(temporaryRoot, "canvas-toolkit-package-")));
assert.equal(dirname(consumer), temporaryRoot);
const runNpm = (args, cwd) =>
    execFileSync(process.execPath, [npm, ...args], { cwd, stdio: "inherit" });

try {
    runNpm(["run", "build"], project);
    execFileSync(process.execPath, [join(project, "tools/check-public-api.mjs")], { cwd: project, stdio: "inherit" });
    runNpm(["pack", "--pack-destination", consumer, "--loglevel=error"], project);
    const archives = readdirSync(consumer).filter(name => name.endsWith(".tgz"));
    assert.equal(archives.length, 1, "Expected npm pack to create one archive.");
    const archive = join(consumer, archives[0]);

    writeFileSync(join(consumer, "package.json"), JSON.stringify({
        name: "canvas-toolkit-smoke-consumer",
        private: true
    }));
    runNpm([
        "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund",
        "--no-package-lock", "--cache", join(consumer, ".npm-cache"), archive
    ], consumer);

    const typeConsumer = join(consumer, "public-api-consumer.mts");
    writeFileSync(typeConsumer, readFileSync(join(project, "tests/public-api-consumer.mts")));
    execFileSync(process.execPath, [join(project, "node_modules/typescript/bin/tsc"),
        "--noEmit", "--strict", "--noUncheckedIndexedAccess", "--exactOptionalPropertyTypes",
        "--module", "NodeNext", "--moduleResolution", "NodeNext", "--target", "ES2022",
        "--lib", "ES2022,DOM,DOM.Iterable", "--skipLibCheck", "false", typeConsumer
    ], { cwd: consumer, stdio: "inherit" });

    execFileSync(process.execPath, ["--input-type=module", "--eval", `
        import assert from "node:assert/strict";
        import * as publicApi from "canvas-toolkit-lib";
        import { CApplication, CPushButton, CGridLayout } from "canvas-toolkit-lib";

        for (const name of ["CLayout", "CStyle", "CDefaultStyle", "CAbstractButton", "CAbstractAnimation",
            "CEasingCurve", "CTextCharFormat", "CItemSelectionModel", "CTimer"]) {
            assert.equal(typeof publicApi[name], "function", name + " must be exported at runtime");
        }
        for (const name of ["CEchoMode", "CValidatorState", "CIconMode", "CIconState", "CWizardButton"]) {
            assert.equal(typeof publicApi[name], "object", name + " must be exported at runtime");
        }
        assert.equal("setFillStyle" in publicApi.CPainter.prototype, false);
        assert.equal("setStrokeStyle" in publicApi.CPainter.prototype, false);
        assert.equal("CAnimationDriver" in publicApi, false);
        assert.equal("CListViewHelper" in publicApi, false);
        assert.equal(typeof CApplication.prototype.run, "function");
        assert.equal(typeof CPushButton, "function");
        assert.equal(typeof CGridLayout, "function");
        console.log("Canvas Toolkit package imports verified.");
    `], { cwd: consumer, stdio: "inherit" });
} finally {
    rmSync(consumer, { recursive: true, force: true });
}
