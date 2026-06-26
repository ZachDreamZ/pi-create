/**
 * scaffold_add — Add components to an existing scaffolded project.
 */
import * as fs from "node:fs";
import * as path from "node:path";

export type AddableComponent = "tool" | "command" | "skill" | "test" | "ci" | "readme";

export interface ScaffoldAddParams {
  component: AddableComponent;
  name: string;
}

export interface ScaffoldAddResult {
  filesCreated: string[];
  component: AddableComponent;
  message: string;
}

function toolTemplate(_pkgName: string, toolName: string): string {
  return `/**
 * ${toolName} tool implementation.
 */
export function ${toolName}(input: string): string {
  return \`${toolName}: \${input}\`;
}
`;
}

function toolTestTemplate(toolName: string): string {
  return `import { describe, it, expect } from "vitest";
import { ${toolName} } from "./${toolName}.js";

describe("${toolName}", () => {
  it("should process input", () => {
    expect(${toolName}("test")).toContain("test");
  });
});
`;
}

function commandTemplate(name: string): string {
  return `import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function register(api: ExtensionAPI): void {
  api.registerCommand({
    name: "/${name}",
    description: "Description for /${name} command",
    async execute(args, ctx) {
      return \`Command /${name} executed with args: \${args}\`;
    },
  });
}
`;
}

function skillMdTemplate(name: string): string {
  return `---
name: ${name}
description: "Skill description"
version: 0.0.1
---

# ${name}

Describe this skill here.
`;
}

function ciYmlTemplate(): string {
  return `name: CI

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
}

function readmeTemplate(pkgName: string): string {
  return `# ${pkgName}

> Description of the package.

## Installation

\`\`\`bash
pi install npm:${pkgName}
\`\`\`

## What It Does

Describe functionality here.

## License

MIT
`;
}

export function scaffoldAdd(params: ScaffoldAddParams): ScaffoldAddResult {
  const { component, name } = params;
  const cwd = process.cwd();
  const filesCreated: string[] = [];

  // Detect package name from package.json
  let pkgName = "pi-unknown";
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(cwd, "package.json"), "utf-8"));
    pkgName = pkg.name || pkgName;
  } catch {
    // No package.json found — use name as-is
  }

  switch (component) {
    case "tool": {
      const toolPath = path.join(cwd, "src", "tools", `${name}.ts`);
      fs.mkdirSync(path.dirname(toolPath), { recursive: true });
      fs.writeFileSync(toolPath, toolTemplate(pkgName, name), "utf-8");
      filesCreated.push(`src/tools/${name}.ts`);

      const testPath = path.join(cwd, "src", "tools", `${name}.test.ts`);
      fs.writeFileSync(testPath, toolTestTemplate(name), "utf-8");
      filesCreated.push(`src/tools/${name}.test.ts`);
      break;
    }

    case "command": {
      const cmdPath = path.join(cwd, "src", "commands", `${name}.ts`);
      fs.mkdirSync(path.dirname(cmdPath), { recursive: true });
      fs.writeFileSync(cmdPath, commandTemplate(name), "utf-8");
      filesCreated.push(`src/commands/${name}.ts`);
      break;
    }

    case "skill": {
      const skillPath = path.join(cwd, "skills", "SKILL.md");
      fs.mkdirSync(path.dirname(skillPath), { recursive: true });
      fs.writeFileSync(skillPath, skillMdTemplate(name), "utf-8");
      filesCreated.push("skills/SKILL.md");
      break;
    }

    case "test": {
      const testPath = path.join(cwd, "src", `${name}.test.ts`);
      fs.writeFileSync(testPath, toolTestTemplate(name), "utf-8");
      filesCreated.push(`src/${name}.test.ts`);
      break;
    }

    case "ci": {
      const ciPath = path.join(cwd, ".github", "workflows", "ci.yml");
      fs.mkdirSync(path.dirname(ciPath), { recursive: true });
      fs.writeFileSync(ciPath, ciYmlTemplate(), "utf-8");
      filesCreated.push(".github/workflows/ci.yml");
      break;
    }

    case "readme": {
      const readmePath = path.join(cwd, "README.md");
      fs.writeFileSync(readmePath, readmeTemplate(pkgName), "utf-8");
      filesCreated.push("README.md");
      break;
    }
  }

  return {
    filesCreated,
    component,
    message: `Added ${component} '${name}' — ${filesCreated.length} file(s) created`,
  };
}
