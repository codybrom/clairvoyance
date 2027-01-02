// Registers this site's read-only tools with browser agents through WebMCP
// (https://github.com/webmachinelearning/webmcp). The definitions come from
// /tools.json, the same file the /mcp server reads (edge/mcp.ts), and each tool
// fetches a Markdown file this site already publishes. Does nothing in
// browsers without WebMCP.
import {
  callTool,
  type ToolDefinition,
  type ToolManifest,
  type ToolResult,
} from "../../edge/mcp.ts";

interface Registration {
  name: string;
  title: string;
  description: string;
  inputSchema: ToolDefinition["inputSchema"];
  annotations: { readOnlyHint: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
}

/** The WebMCP surface: `registerTool` in current drafts, `provideContext` in older ones. */
export interface ModelContext {
  registerTool?: (tool: Registration) => void;
  provideContext?: (context: { tools: Registration[] }) => void;
}

declare global {
  interface Document {
    modelContext?: ModelContext;
  }
  interface Navigator {
    modelContext?: ModelContext;
  }
}

export interface WebMcpEnvironment {
  /** The page's WebMCP API, if the browser has one. */
  modelContext: ModelContext | undefined;
  fetch: typeof fetch;
  origin: string;
}

export async function registerWebMcpTools(
  env: WebMcpEnvironment,
): Promise<void> {
  const { modelContext } = env;
  if (!modelContext?.registerTool && !modelContext?.provideContext) return;

  let manifest: ToolManifest;
  try {
    const response = await env.fetch(new URL("/tools.json", env.origin));
    if (!response.ok) return;
    manifest = await response.json();
  } catch (error) {
    console.warn("Clairvoyance's WebMCP tools didn't load.", error);
    return;
  }

  const registrations = manifest.tools.map((tool) => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: { readOnlyHint: tool.readOnly },
    execute: (input: Record<string, unknown>) =>
      callTool(tool, input, env.origin, (url) => env.fetch(url)),
  }));

  if (modelContext.registerTool) {
    for (const registration of registrations) {
      try {
        modelContext.registerTool(registration);
      } catch (error) {
        // Already registered, or the browser rejected this tool's shape.
        console.warn(`WebMCP didn't take ${registration.name}.`, error);
      }
    }
  } else {
    modelContext.provideContext?.({ tools: registrations });
  }
}
