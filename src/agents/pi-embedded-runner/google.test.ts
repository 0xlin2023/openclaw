import type { AgentTool } from "@mariozechner/pi-agent-core";
import { describe, expect, it } from "vitest";
import { findUnsupportedSchemaKeywords, sanitizeToolsForGoogle } from "./google.js";

describe("sanitizeToolsForGoogle", () => {
  const createTool = (parameters?: unknown) =>
    ({
      name: "test",
      description: "test",
      parameters,
      execute: async () => ({ ok: true, content: [] }),
    }) as unknown as AgentTool;

  const expectFormatRemoved = (
    sanitized: AgentTool,
    key: "additionalProperties" | "patternProperties",
  ) => {
    const params = sanitized.parameters as {
      additionalProperties?: unknown;
      patternProperties?: unknown;
      properties?: Record<string, { format?: unknown }>;
    };
    expect(params[key]).toBeUndefined();
    expect(params.properties?.foo?.format).toBeUndefined();
  };

  it("strips unsupported schema keywords for Google providers", () => {
    const tool = createTool({
      type: "object",
      additionalProperties: false,
      properties: {
        foo: {
          type: "string",
          format: "uuid",
        },
      },
    });
    const [sanitized] = sanitizeToolsForGoogle({
      tools: [tool],
      provider: "google-gemini-cli",
    });
    expectFormatRemoved(sanitized, "additionalProperties");
  });

  it("returns original tools for non-google providers", () => {
    const tool = createTool({
      type: "object",
      additionalProperties: false,
      properties: {
        foo: {
          type: "string",
          format: "uuid",
        },
      },
    });
    const sanitized = sanitizeToolsForGoogle({
      tools: [tool],
      provider: "openai",
    });

    expect(sanitized).toEqual([tool]);
    expect(sanitized[0]).toBe(tool);
  });

  it("normalizes missing parameters for google-vertex", () => {
    const tool = createTool(undefined);
    const [sanitized] = sanitizeToolsForGoogle({
      tools: [tool],
      provider: "google-vertex",
    });
    expect(sanitized.parameters).toEqual({
      type: "object",
      properties: {},
    });
  });

  it("handles malformed properties for google-gemini-cli", () => {
    const tool = createTool({
      type: "object",
      properties: null,
    });
    const [sanitized] = sanitizeToolsForGoogle({
      tools: [tool],
      provider: "google-gemini-cli",
    });
    expect(sanitized.parameters).toEqual({
      type: "object",
      properties: {},
    });
  });
});

describe("findUnsupportedSchemaKeywords", () => {
  it("does not throw when properties is null", () => {
    expect(() =>
      findUnsupportedSchemaKeywords(
        {
          type: "object",
          properties: null,
        },
        "root",
      ),
    ).not.toThrow();
  });
});
