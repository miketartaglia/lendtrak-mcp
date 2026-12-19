#!/usr/bin/env node
"use strict";

/*
    LENDTRAK MCP SERVER (local / stdio)

    Exposes one Lendtrak tenant's own loan data to an MCP client over
    stdio, authenticated with a self-service API key generated from the
    tenant's own Settings > API Access page (see apiKeyAuth.js and the
    /api/v1/* routes in the main LendTrak repo). Read-only, first pass --
    matches the main repo's own multi-tenant API key plan.

    Config (environment variables):
        LENDTRAK_API_KEY  - required. Generated in Settings > API Access.
        LENDTRAK_API_URL  - optional, defaults to https://app.lendtrak.app

    For a no-install option, see http-server.js -- the same tools, hosted
    at https://app.lendtrak.app/mcp, authenticated per-request instead of
    via this fixed environment variable.
*/

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { registerTools } = require("./tools");

const apiKey = process.env.LENDTRAK_API_KEY;
const baseUrl = (process.env.LENDTRAK_API_URL || "https://app.lendtrak.app").replace(/\/+$/, "");

if (!apiKey) {
    console.error("LENDTRAK_API_KEY is not set. Generate one in Lendtrak under Settings > API Access.");
    process.exit(1);
}

const server = new McpServer({ name: "lendtrak-mcp", version: "1.0.0" });
registerTools(server, { apiKey, baseUrl });

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

main().catch((err) => {
    console.error("Lendtrak MCP server failed to start:", err);
    process.exit(1);
});
