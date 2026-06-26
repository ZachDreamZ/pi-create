/**
 * scaffold_validate — Validate a scaffolded pi.dev project.
 */
import * as fs from "node:fs";
import * as path from "node:path";

export interface ScaffoldValidateParams {
  projectPath?: string;
}

export interface ValidationCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface ScaffoldValidateResult {
  checks: ValidationCheck[];
  passed: number;
  failed: number;
  summary: string;
}

const REQUIRED_PEER_DEPS = [
  "@earendil-works/pi-ai",
  "@earendil-works/pi-agent-core",
  "@earendil-works/pi-coding-agent",
  "@earendil-works/pi-tui",
  "typebox",
];

const PIPELINE_TOOLS = [
  "pi-commit-lint",
  "pi-changelog",
  "pi-ci",
  "pi-release",
  "pi-readme",
  "pi-env-guard",
];

export function scaffoldValidate(params: ScaffoldValidateParams): ScaffoldValidateResult {
  const projectPath = params.projectPath || process.cwd();
  const checks: ValidationCheck[] = [];

  // 1. Check package.json exists and is valid
  let pkg: Record<string, unknown> = {};
  try {
    const raw = fs.readFileSync(path.join(projectPath, "package.json"), "utf-8");
    pkg = JSON.parse(raw);
    checks.push({ name: "package.json", passed: true, detail: "Found and valid JSON" });
  } catch {
    checks.push({ name: "package.json", passed: false, detail: "Missing or invalid JSON" });
    return summarize(checks);
  }

  // 2. Check name starts with pi-
  const name = String(pkg.name || "");
  if (name.startsWith("pi-") || name.startsWith("@")) {
    checks.push({ name: "package name", passed: true, detail: `Name: ${name}` });
  } else {
    checks.push({
      name: "package name",
      passed: false,
      detail: `Name '${name}' should start with 'pi-' or be scoped`,
    });
  }

  // 3. Check keywords include 'pi-package'
  const keywords = (pkg.keywords as string[]) || [];
  if (keywords.includes("pi-package")) {
    checks.push({ name: "keywords", passed: true, detail: "Contains 'pi-package'" });
  } else {
    checks.push({ name: "keywords", passed: false, detail: "Missing 'pi-package' in keywords" });
  }

  // 4. Check peer dependencies
  const peers = (pkg.peerDependencies as Record<string, string>) || {};
  const missingPeers = REQUIRED_PEER_DEPS.filter((dep) => !(dep in peers));
  if (missingPeers.length === 0) {
    checks.push({ name: "peer dependencies", passed: true, detail: "All required peers present" });
  } else {
    checks.push({
      name: "peer dependencies",
      passed: false,
      detail: `Missing: ${missingPeers.join(", ")}`,
    });
  }

  // 5. Check pi config
  const pi = pkg.pi as Record<string, unknown> | undefined;
  if (pi && (pi.extensions || pi.commands || pi.skills)) {
    const entries = [
      pi.extensions ? "extensions" : null,
      pi.commands ? "commands" : null,
      pi.skills ? "skills" : null,
    ].filter(Boolean);
    checks.push({ name: "pi config", passed: true, detail: `Configured: ${entries.join(", ")}` });
  } else {
    checks.push({ name: "pi config", passed: false, detail: "Missing 'pi' field in package.json" });
  }

  // 6. Check tsconfig.json strict mode
  try {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(projectPath, "tsconfig.json"), "utf-8"));
    if (tsconfig.compilerOptions?.strict === true) {
      checks.push({ name: "TypeScript strict", passed: true, detail: "strict: true" });
    } else {
      checks.push({ name: "TypeScript strict", passed: false, detail: "strict mode not enabled" });
    }
  } catch {
    checks.push({ name: "TypeScript strict", passed: false, detail: "tsconfig.json not found" });
  }

  // 7. Check biome.json exists
  const hasBiome = fs.existsSync(path.join(projectPath, "biome.json"));
  checks.push({
    name: "biome.json",
    passed: hasBiome,
    detail: hasBiome ? "Found" : "Missing biome.json",
  });

  // 8. Check vitest.config.ts exists
  const hasVitest = fs.existsSync(path.join(projectPath, "vitest.config.ts"));
  checks.push({
    name: "vitest.config.ts",
    passed: hasVitest,
    detail: hasVitest ? "Found" : "Missing vitest.config.ts",
  });

  // 9. Check src/index.ts exists
  const hasIndex = fs.existsSync(path.join(projectPath, "src", "index.ts"));
  checks.push({
    name: "src/index.ts",
    passed: hasIndex,
    detail: hasIndex ? "Found" : "Missing src/index.ts entry point",
  });

  // 10. Check pipeline tools wired (for full variant)
  const deps = { ...((pkg.dependencies as Record<string, string>) || {}), ...peers };
  const wiredTools = PIPELINE_TOOLS.filter((tool) => tool in deps);
  if (wiredTools.length > 0) {
    checks.push({
      name: "pipeline tools",
      passed: true,
      detail: `Wired: ${wiredTools.join(", ")}`,
    });
  } else {
    checks.push({
      name: "pipeline tools",
      passed: false,
      detail: "No pipeline tools found in dependencies (may be optional for non-full variants)",
    });
  }

  return summarize(checks);
}

function summarize(checks: ValidationCheck[]): ScaffoldValidateResult {
  const passed = checks.filter((c) => c.passed).length;
  const failed = checks.filter((c) => !c.passed).length;
  const summary = `${passed}/${checks.length} checks passed${failed > 0 ? ` (${failed} failed)` : ""}`;
  return { checks, passed, failed, summary };
}
