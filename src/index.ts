/**
 * pi-create — Project scaffolder for pi.dev extensions with pipeline integration.
 *
 * Tools:
 *   scaffold_project — Create a new pi.dev extension project
 *   scaffold_add     — Add components to an existing scaffolded project
 *   scaffold_validate — Validate a scaffolded project
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { scaffoldAdd } from "./tools/scaffold-add.js";
import { scaffoldProject } from "./tools/scaffold-project.js";
import { scaffoldValidate } from "./tools/scaffold-validate.js";

export default function register(api: ExtensionAPI): void {
  // ── scaffold_project ──
  api.registerTool({
    name: "scaffold_project",
    label: "Scaffold Project",
    description:
      "Create a new pi.dev extension project from a template variant with pipeline tools pre-wired",
    parameters: Type.Object({
      name: Type.String({ description: "Project name (e.g. 'pi-my-tool')" }),
      description: Type.String({ description: "Short description of the project" }),
      variant: Type.Union(
        [
          Type.Literal("tool"),
          Type.Literal("command"),
          Type.Literal("skill"),
          Type.Literal("full"),
        ],
        { description: "Template variant: tool, command, skill, or full" },
      ),
      features: Type.Optional(
        Type.Array(Type.String(), {
          description: "Optional list of features to include",
        }),
      ),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate) {
      const result = scaffoldProject({
        name: params.name,
        description: params.description,
        variant: params.variant,
        features: params.features,
      });

      const text = [
        `✅ Scaffolded ${result.variant} project: ${params.name}`,
        `📁 ${result.filesCreated.length} files created at ${result.projectPath}`,
        "",
        "Files:",
        ...result.filesCreated.map((f) => `  - ${f}`),
        "",
        "Next steps:",
        ...result.nextSteps.map((s) => `  → ${s}`),
      ].join("\n");

      return {
        content: [{ type: "text" as const, text }],
        details: result,
      };
    },
  });

  // ── scaffold_add ──
  api.registerTool({
    name: "scaffold_add",
    label: "Scaffold Add",
    description:
      "Add components (tool, command, skill, test, ci, readme) to an existing scaffolded project",
    parameters: Type.Object({
      component: Type.Union(
        [
          Type.Literal("tool"),
          Type.Literal("command"),
          Type.Literal("skill"),
          Type.Literal("test"),
          Type.Literal("ci"),
          Type.Literal("readme"),
        ],
        { description: "Component type to add" },
      ),
      name: Type.String({ description: "Name for the new component" }),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate) {
      const result = scaffoldAdd({
        component: params.component,
        name: params.name,
      });

      const text = [
        `✅ ${result.message}`,
        "",
        "Files created:",
        ...result.filesCreated.map((f) => `  - ${f}`),
      ].join("\n");

      return {
        content: [{ type: "text" as const, text }],
        details: result,
      };
    },
  });

  // ── scaffold_validate ──
  api.registerTool({
    name: "scaffold_validate",
    label: "Scaffold Validate",
    description:
      "Validate a scaffolded pi.dev project — checks package.json, TypeScript strict mode, peer deps, pipeline tools",
    parameters: Type.Object({
      projectPath: Type.Optional(
        Type.String({ description: "Path to project directory (defaults to cwd)" }),
      ),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate) {
      const result = scaffoldValidate({
        projectPath: params.projectPath,
      });

      const lines = [
        `📋 Validation: ${result.summary}`,
        "",
        ...result.checks.map((c) => `${c.passed ? "✅" : "❌"} ${c.name}: ${c.detail}`),
      ];

      if (result.failed > 0) {
        lines.push("", `⚠️ ${result.failed} check(s) failed — review above for details`);
      } else {
        lines.push("", "🎉 All checks passed — project is ready!");
      }

      return {
        content: [{ type: "text" as const, text: lines.join("\n") }],
        details: result,
      };
    },
  });
}
