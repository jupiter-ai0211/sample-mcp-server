#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const notes: { title: string; content: string; ts: string }[] = [];

const server = new McpServer({
  name: "project-notes",
  version: "1.0.0",
});

server.tool(
  "add_note",
  "Add a note about the project",
  { title: z.string(), content: z.string() },
  async ({ title, content }) => {
    try {
      notes.push({ title, content, ts: new Date().toISOString() });
      return {
        content: [{ type: "text", text: `Added note: ${title}` }],
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to add note: ${String(err)}`,
          },
        ],
      };
    }
  }
);

server.tool(
  "search_notes",
  "Search notes by keyword",
  { query: z.string() },
  async ({ query }) => {
    const q = query.toLowerCase();
    const results = notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
    );
    if (results.length === 0) {
      return {
        content: [{ type: "text", text: "No notes found." }],
      };
    }
    const text = results
      .map((n) => `**${n.title}** (${n.ts})\n${n.content}`)
      .join("\n\n");
    return { content: [{ type: "text", text }] };
  }
);

server.resource(
  "notes://summary",
  "notes://summary",
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        text: `Total notes: ${notes.length}\n\n${notes.map((n) => `- ${n.title}`).join("\n")}`,
        mimeType: "text/plain",
      },
    ],
  })
);

console.error("[project-notes] Server started");

const transport = new StdioServerTransport();
await server.connect(transport);
