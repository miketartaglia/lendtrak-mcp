#!/usr/bin/env node
"use strict";

/*
    LENDTRAK MCP SERVER (hosted / Streamable HTTP)

    The no-install counterpart to index.js: same five tools, but reached
    over HTTPS at https://app.lendtrak.app/mcp instead of spawned as a
    local process. Each request carries its own tenant's API key as a
    Bearer token -- there's no single fixed key for this process, unlike
    index.js's LENDTRAK_API_KEY. A fresh McpServer is built per request
    (stateless mode) since nothing needs to persist between calls.

    Config (environment variables):
        PORT              - optional, defaults to 3001. Bound to 127.0.0.1
                             only; nginx is what actually terminates TLS
                             and exposes this publicly at /mcp.
        LENDTRAK_API_URL  - optional, defaults to https://app.lendtrak.app
        MCP_ALLOWED_HOSTS - optional, comma-separated Host header allowlist
                             for DNS-rebinding protection. Defaults to
                             app.lendtrak.app,localhost,127.0.0.1.
*/

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { createMcpExpressApp } = require("@modelcontextprotocol/sdk/server/express.js");
const { registerTools } = require("./tools");

const PORT = Number(process.env.PORT || 3001);
const baseUrl = (process.env.LENDTRAK_API_URL || "https://app.lendtrak.app").replace(/\/+$/, "");
const allowedHosts = (process.env.MCP_ALLOWED_HOSTS || "app.lendtrak.app,localhost,127.0.0.1")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean);

function jsonRpcError(res, status, message) {
    res.status(status).json({
        jsonrpc: "2.0",
        error: { code: -32000, message },
        id: null
    });
}

function extractBearerToken(req) {
    const header = req.headers["authorization"] || "";
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    return match ? match[1].trim() : null;
}

const app = createMcpExpressApp({ allowedHosts });

app.post("/mcp", async (req, res) => {
    const apiKey = extractBearerToken(req);

    if (!apiKey) {
        jsonRpcError(res, 401, "Missing API key. Pass it as 'Authorization: Bearer <your Lendtrak API key>'.");
        return;
    }

    const server = new McpServer({ name: "lendtrak-mcp", version: "1.0.0" });
    registerTools(server, { apiKey, baseUrl });

    try {
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
        res.on("close", () => {
            transport.close();
            server.close();
        });
    } catch (err) {
        console.error("Error handling MCP request:", err);
        if (!res.headersSent) {
            jsonRpcError(res, 500, "Internal server error");
        }
    }
});

app.get("/mcp", (req, res) => {
    jsonRpcError(res, 405, "Method not allowed.");
});

app.delete("/mcp", (req, res) => {
    jsonRpcError(res, 405, "Method not allowed.");
});

app.listen(PORT, "127.0.0.1", () => {
    console.log(`Lendtrak hosted MCP server listening on 127.0.0.1:${PORT}`);
});
