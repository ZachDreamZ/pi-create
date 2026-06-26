/**
 * scaffold_project — Create a new pi.dev extension project from a template.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { type TemplateVariant, getTemplateFiles } from "../templates.js";

export interface ScaffoldProjectParams {
  name: string;
  description: string;
  variant: TemplateVariant;
  features?: string[];
}

export interface ScaffoldProjectResult {
  projectPath: string;
  filesCreated: string[];
  variant: TemplateVariant;
  nextSteps: string[];
}

export function scaffoldProject(params: ScaffoldProjectParams): ScaffoldProjectResult {
  const { name, description, variant } = params;
  const pkgName = name.startsWith("pi-") ? name : `pi-${name}`;
  const projectPath = path.resolve(process.cwd(), pkgName);

  // Create project directory
  fs.mkdirSync(projectPath, { recursive: true });

  // Generate all template files
  const files = getTemplateFiles(variant, name, description);
  const filesCreated: string[] = [];

  for (const file of files) {
    const filePath = path.join(projectPath, file.path);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, file.content, "utf-8");
    filesCreated.push(file.path);
  }

  const nextSteps = [`cd ${pkgName}`, "npm install", "npm run build", "npm test"];

  if (variant === "full") {
    nextSteps.push("git init && git add -A && git commit -m 'feat: initial scaffold'");
    nextSteps.push("chmod +x scripts/changelog.sh .husky/commit-msg");
  }

  return { projectPath, filesCreated, variant, nextSteps };
}
