import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TEMPLATE_INFO, getTemplateFiles } from "./templates.js";
import { scaffoldAdd } from "./tools/scaffold-add.js";
import { scaffoldProject } from "./tools/scaffold-project.js";
import { scaffoldValidate } from "./tools/scaffold-validate.js";

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-create-test-"));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

// ── Template tests ──

describe("templates", () => {
  it("should have all 4 variants defined", () => {
    expect(Object.keys(TEMPLATE_INFO)).toEqual(
      expect.arrayContaining(["tool", "command", "skill", "full"]),
    );
  });

  it("should generate correct number of files for each variant", () => {
    expect(getTemplateFiles("tool", "pi-test", "Test").length).toBeGreaterThanOrEqual(7);
    expect(getTemplateFiles("command", "pi-test", "Test").length).toBeGreaterThanOrEqual(6);
    expect(getTemplateFiles("skill", "pi-test", "Test").length).toBeGreaterThanOrEqual(8);
    expect(getTemplateFiles("full", "pi-test", "Test").length).toBeGreaterThanOrEqual(10);
  });

  it("should replace placeholders in generated content", () => {
    const files = getTemplateFiles("tool", "pi-greet", "A greeting tool");
    const readme = files.find((f) => f.path === "README.md");
    expect(readme).toBeDefined();
    expect(readme?.content).toContain("pi-greet");
    expect(readme?.content).toContain("A greeting tool");
  });

  it("should include pipeline files only in full variant", () => {
    const full = getTemplateFiles("full", "pi-test", "Test");
    const ciFile = full.find((f) => f.path === ".github/workflows/ci.yml");
    expect(ciFile).toBeDefined();

    const tool = getTemplateFiles("tool", "pi-test", "Test");
    const noCi = tool.find((f) => f.path === ".github/workflows/ci.yml");
    expect(noCi).toBeUndefined();
  });

  it("should include pi-package keyword in package.json", () => {
    const files = getTemplateFiles("tool", "pi-test", "Test");
    const pkg = files.find((f) => f.path === "package.json");
    expect(pkg).toBeDefined();
    expect(pkg?.content).toContain("pi-package");
  });
});

// ── scaffold_project tests ──

describe("scaffold_project", () => {
  it("should scaffold a tool project", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldProject({
      name: "pi-greet",
      description: "A greeting tool",
      variant: "tool",
    });

    process.chdir(origCwd);

    expect(result.variant).toBe("tool");
    expect(result.filesCreated.length).toBeGreaterThanOrEqual(7);
    expect(fs.existsSync(path.join(result.projectPath, "package.json"))).toBe(true);
    expect(fs.existsSync(path.join(result.projectPath, "src", "index.ts"))).toBe(true);
    expect(fs.existsSync(path.join(result.projectPath, "src", "tools", "example.ts"))).toBe(true);
  });

  it("should scaffold a full project with pipeline files", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldProject({
      name: "pi-pipeline-pkg",
      description: "Full pipeline test",
      variant: "full",
    });

    process.chdir(origCwd);

    expect(result.variant).toBe("full");
    expect(result.filesCreated).toContain(".github/workflows/ci.yml");
    expect(result.filesCreated).toContain("scripts/changelog.sh");
    expect(result.filesCreated).toContain(".husky/commit-msg");
    expect(result.filesCreated).toContain(".env.example");
    expect(result.filesCreated).toContain("skills/SKILL.md");
  });

  it("should prepend pi- prefix if missing", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldProject({
      name: "greet",
      description: "Test",
      variant: "tool",
    });

    process.chdir(origCwd);
    expect(result.projectPath).toContain("pi-greet");
  });

  it("should generate valid package.json with correct peer deps", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldProject({
      name: "pi-test",
      description: "Test",
      variant: "tool",
    });

    process.chdir(origCwd);

    const pkg = JSON.parse(fs.readFileSync(path.join(result.projectPath, "package.json"), "utf-8"));
    expect(pkg.peerDependencies).toBeDefined();
    expect(pkg.peerDependencies["@earendil-works/pi-coding-agent"]).toBe("*");
    expect(pkg.peerDependencies.typebox).toBe("*");
    expect(pkg.keywords).toContain("pi-package");
  });
});

// ── scaffold_add tests ──

describe("scaffold_add", () => {
  it("should add a tool component", () => {
    // Set up a minimal project first
    fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ name: "pi-test" }));

    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldAdd({ component: "tool", name: "fetch_data" });

    process.chdir(origCwd);

    expect(result.filesCreated).toContain("src/tools/fetch_data.ts");
    expect(result.filesCreated).toContain("src/tools/fetch_data.test.ts");
    expect(fs.existsSync(path.join(tmpDir, "src", "tools", "fetch_data.ts"))).toBe(true);
  });

  it("should add a ci component", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldAdd({ component: "ci", name: "ci" });

    process.chdir(origCwd);

    expect(result.filesCreated).toContain(".github/workflows/ci.yml");
    expect(fs.existsSync(path.join(tmpDir, ".github", "workflows", "ci.yml"))).toBe(true);
  });

  it("should add a readme component", () => {
    fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ name: "pi-readme-test" }));

    const origCwd = process.cwd();
    process.chdir(tmpDir);

    const result = scaffoldAdd({ component: "readme", name: "readme" });

    process.chdir(origCwd);

    expect(result.filesCreated).toContain("README.md");
    const content = fs.readFileSync(path.join(tmpDir, "README.md"), "utf-8");
    expect(content).toContain("pi-readme-test");
  });
});

// ── scaffold_validate tests ──

describe("scaffold_validate", () => {
  it("should validate a correctly scaffolded project", () => {
    const origCwd = process.cwd();
    process.chdir(tmpDir);

    scaffoldProject({
      name: "pi-valid-test",
      description: "Validation test",
      variant: "full",
    });

    const projPath = path.join(tmpDir, "pi-valid-test");
    const result = scaffoldValidate({ projectPath: projPath });

    process.chdir(origCwd);

    expect(result.passed).toBeGreaterThanOrEqual(6);
    expect(result.checks.find((c) => c.name === "package.json")?.passed).toBe(true);
    expect(result.checks.find((c) => c.name === "TypeScript strict")?.passed).toBe(true);
    expect(result.checks.find((c) => c.name === "keywords")?.passed).toBe(true);
  });

  it("should fail on missing project", () => {
    const result = scaffoldValidate({ projectPath: "/nonexistent" });
    expect(result.failed).toBeGreaterThanOrEqual(1);
    expect(result.checks.find((c) => c.name === "package.json")?.passed).toBe(false);
  });
});
