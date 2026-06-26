/**
 * Template definitions for pi.dev project scaffolding.
 * Each variant produces a different set of files with appropriate boilerplate.
 */

export type TemplateVariant = "tool" | "command" | "skill" | "full";

export interface TemplateFile {
  /** Relative path within the scaffolded project */
  path: string;
  /** File content */
  content: string;
}

export interface TemplateInfo {
  variant: TemplateVariant;
  label: string;
  description: string;
  files: string[];
}

export const TEMPLATE_INFO: Record<TemplateVariant, TemplateInfo> = {
  tool: {
    variant: "tool",
    label: "Tool Extension",
    description: "Single-tool extension (minimal, ~150 LOC scaffolded)",
    files: [
      "package.json",
      "tsconfig.json",
      "biome.json",
      "vitest.config.ts",
      ".gitignore",
      "src/index.ts",
      "src/tools/example.ts",
      "README.md",
    ],
  },
  command: {
    variant: "command",
    label: "Command Extension",
    description: "Command-only extension (no tools, ~100 LOC)",
    files: [
      "package.json",
      "tsconfig.json",
      "biome.json",
      "vitest.config.ts",
      ".gitignore",
      "src/index.ts",
      "README.md",
    ],
  },
  skill: {
    variant: "skill",
    label: "Skill Package",
    description: "Full skill package (tools + commands, ~300 LOC)",
    files: [
      "package.json",
      "tsconfig.json",
      "biome.json",
      "vitest.config.ts",
      ".gitignore",
      "src/index.ts",
      "src/tools/example.ts",
      "skills/SKILL.md",
      "README.md",
    ],
  },
  full: {
    variant: "full",
    label: "Full Pipeline Package",
    description: "Complete package with all pipeline tools pre-wired (~450 LOC)",
    files: [
      "package.json",
      "tsconfig.json",
      "biome.json",
      "vitest.config.ts",
      ".gitignore",
      "src/index.ts",
      "src/tools/example.ts",
      "skills/SKILL.md",
      "README.md",
      ".github/workflows/ci.yml",
      "scripts/changelog.sh",
      ".husky/commit-msg",
      ".env.example",
    ],
  },
};

// ── Shared config templates ──

const TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}`;

const BIOME_JSON = `{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": { "enabled": true },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "correctness": {
        "noUnusedVariables": "warn",
        "noUnusedImports": "warn"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  }
}`;

const VITEST_CONFIG = `import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
    },
  },
});`;

const GITIGNORE = `node_modules/
dist/
*.tsbuildinfo
.env
.env.local
*.log
.DS_Store
Thumbs.db
coverage/`;

// ── Package.json templates ──

function pkgJson(name: string, description: string, variant: TemplateVariant): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  const piConfig: Record<string, string[]> = {};

  if (variant === "command" || variant === "skill" || variant === "full") {
    piConfig.commands = ["./dist/index.js"];
  }
  if (variant === "tool" || variant === "skill" || variant === "full") {
    piConfig.extensions = ["./dist/index.js"];
  }
  if (variant === "skill" || variant === "full") {
    piConfig.skills = ["./skills"];
  }

  const pkg: Record<string, unknown> = {
    name: pkgName,
    version: "0.0.1",
    description,
    main: "dist/index.js",
    types: "dist/index.d.ts",
    files: ["dist"],
    scripts: {
      build: "tsc",
      test: "vitest run",
      lint: "biome check .",
      format: "biome check --write .",
    },
    keywords: ["pi-package", "pi"],
    author: "",
    license: "MIT",
    pi: piConfig,
    peerDependencies: {
      "@earendil-works/pi-ai": "*",
      "@earendil-works/pi-agent-core": "*",
      "@earendil-works/pi-coding-agent": "*",
      "@earendil-works/pi-tui": "*",
      typebox: "*",
    },
    devDependencies: {
      "@earendil-works/pi-ai": "latest",
      "@earendil-works/pi-agent-core": "latest",
      "@earendil-works/pi-coding-agent": "latest",
      "@earendil-works/pi-tui": "latest",
      typebox: "latest",
      typescript: "^5.7.0",
      vitest: "^3.1.0",
      "@biomejs/biome": "^1.9.0",
    },
  };

  return JSON.stringify(pkg, null, 2);
}

// ── Source templates ──

function indexTool(name: string): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  return `import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { exampleTool } from "./tools/example.js";

export default function register(api: ExtensionAPI): void {
  api.registerTool({
    name: "${pkgName}_example",
    label: "Example Tool",
    description: "An example tool — replace with your own implementation",
    parameters: Type.Object({
      input: Type.String({ description: "Input value" }),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate) {
      return {
        content: [{ type: "text", text: exampleTool(params.input) }],
        details: { input: params.input },
      };
    },
  });
}
`;
}

function commandTemplate(name: string): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  return `import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function register(api: ExtensionAPI): void {
  api.registerCommand({
    name: "/${pkgName.replace("pi-", "")}",
    description: "Description for /${pkgName.replace("pi-", "")} command",
    async execute(args: string) {
      return \`Command ${pkgName} executed with args: \${args}\`;
    },
  });
}
`;
}

function indexSkill(name: string): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  return `import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { exampleTool } from "./tools/example.js";

export default function register(api: ExtensionAPI): void {
  // Tool registration
  api.registerTool({
    name: "${pkgName}_example",
    label: "Example Tool",
    description: "An example tool — replace with your own implementation",
    parameters: Type.Object({
      input: Type.String({ description: "Input value" }),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate) {
      return {
        content: [{ type: "text", text: exampleTool(params.input) }],
        details: { input: params.input },
      };
    },
  });

  // Command registration
  api.registerCommand({
    name: "/${pkgName.replace("pi-", "")}",
    description: "Description for ${pkgName}",
    async execute(args: string) {
      return \`Command ${pkgName} executed with args: \${args}\`;
    },
  });
}
`;
}

const EXAMPLE_TOOL = `/**
 * Example tool implementation.
 * Replace this with your actual tool logic.
 */
export function exampleTool(input: string): string {
  return \`Processed: \${input}\`;
}
`;

function skillMd(name: string, description: string): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  return `---
name: ${pkgName}
description: "${description}"
version: 0.0.1
author: ""
license: MIT
---

# ${pkgName}

${description}

## Usage

Describe how to use this skill here.
`;
}

function readmeMd(name: string, description: string): string {
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  return `# ${pkgName}

> ${description}

## Installation

\`\`\`bash
pi install npm:${pkgName}
\`\`\`

## What It Does

${description}

## Tools

### \`example\`
An example tool — replace with your own.

**Parameters:**
- \`input\` (string, required) — Input value

## Resources

- [npm](https://www.npmjs.com/package/${pkgName})
- [GitHub](https://github.com/ZachDreamZ/${pkgName})
- [pi.dev](https://pi.dev/packages/${pkgName})

## License

MIT
`;
}

// ── Full-variant pipeline extras ──

const CI_YML = `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - run: npm ci
      - run: npm run lint
      - run: npm run build
      - run: npm test
`;

const CHANGELOG_SH = `#!/bin/bash
# Generate changelog from conventional commits
# Requires: git, conventional-changelog (npm i -g conventional-changelog)
set -euo pipefail

if ! command -v conventional-changelog &>/dev/null; then
  echo "Installing conventional-changelog..."
  npm install -g conventional-changelog
fi

conventional-changelog -p angular -i CHANGELOG.md -s
echo "CHANGELOG.md updated."
`;

const COMMIT_MSG_HOOK = `#!/bin/sh
# Validate commit message format (conventional commits)
msg=$(cat "$1")
pattern="^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\\\\(.+\\\\))?: .{1,72}"

if ! echo "$msg" | grep -qE "$pattern"; then
  echo "ERROR: Commit message does not follow Conventional Commits format."
  echo "Expected: type(scope): description"
  echo "Example: feat(tools): add new scaffolding option"
  exit 1
fi
`;

const ENV_EXAMPLE = `# Environment variables for this project
# Copy to .env and fill in values
# XIAOMI_API_KEY=your_key_here
`;

// ── Pipeline wiring files (for "full" variant) ──

function getPipelineFiles(): TemplateFile[] {
  return [
    { path: ".github/workflows/ci.yml", content: CI_YML },
    { path: "scripts/changelog.sh", content: CHANGELOG_SH },
    { path: ".husky/commit-msg", content: COMMIT_MSG_HOOK },
    { path: ".env.example", content: ENV_EXAMPLE },
  ];
}

// ── Main export ──

export function getTemplateFiles(
  variant: TemplateVariant,
  name: string,
  description: string,
): TemplateFile[] {
  const files: TemplateFile[] = [];

  // Shared config files (all variants)
  files.push({ path: "package.json", content: pkgJson(name, description, variant) });
  files.push({ path: "tsconfig.json", content: TSCONFIG });
  files.push({ path: "biome.json", content: BIOME_JSON });
  files.push({ path: "vitest.config.ts", content: VITEST_CONFIG });
  files.push({ path: ".gitignore", content: GITIGNORE });

  // Variant-specific files
  switch (variant) {
    case "tool":
      files.push({ path: "src/index.ts", content: indexTool(name) });
      files.push({ path: "src/tools/example.ts", content: EXAMPLE_TOOL });
      files.push({ path: "README.md", content: readmeMd(name, description) });
      break;

    case "command":
      files.push({ path: "src/index.ts", content: commandTemplate(name) });
      files.push({ path: "README.md", content: readmeMd(name, description) });
      break;

    case "skill":
      files.push({ path: "src/index.ts", content: indexSkill(name) });
      files.push({ path: "src/tools/example.ts", content: EXAMPLE_TOOL });
      files.push({ path: "skills/SKILL.md", content: skillMd(name, description) });
      files.push({ path: "README.md", content: readmeMd(name, description) });
      break;

    case "full":
      files.push({ path: "src/index.ts", content: indexSkill(name) });
      files.push({ path: "src/tools/example.ts", content: EXAMPLE_TOOL });
      files.push({ path: "skills/SKILL.md", content: skillMd(name, description) });
      files.push({ path: "README.md", content: readmeMd(name, description) });
      files.push(...getPipelineFiles());
      break;
  }

  return files;
}
