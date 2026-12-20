# lendtrak-mcp

An MCP server that gives an MCP client (Claude Desktop, Claude Code, Claude.ai, etc.) access to your own Lendtrak loan data, authenticated with your own self-service API key.

Each Lendtrak tenant generates and uses their own key — this server never sees or touches any other tenant's data.

## 1. Generate an API key

In Lendtrak, go to **Settings > API Access**, name a key (e.g. "Claude"), and click **Generate New Key**. Copy the raw key shown — Lendtrak only shows it once.

## 2. Connect

There are two ways to connect, depending on how technical you want to get.

### Hosted (no install)

Lendtrak runs this server for you at `https://app.lendtrak.app/mcp`. Add it as a custom connector/remote MCP server in your client and authenticate with your API key as a Bearer token — no download, no terminal.

#### Claude Code

```
claude mcp add --transport http lendtrak https://app.lendtrak.app/mcp --header "Authorization: Bearer your-key-here"
```

#### Claude Desktop / Claude.ai

Add a custom connector pointing at `https://app.lendtrak.app/mcp`, with an `Authorization` header of `Bearer your-key-here`.

### Local (self-hosted)

If you'd rather run the server yourself — say, you're on a private network policy that disallows third-party connectors — clone this repo and run it locally over stdio instead.

```
git clone https://github.com/miketartaglia/lendtrak-mcp.git
cd lendtrak-mcp
npm install
```

#### Claude Code

```
claude mcp add lendtrak -e LENDTRAK_API_KEY=your-key-here -- node /path/to/lendtrak-mcp/index.js
```

#### Claude Desktop

Add this to `claude_desktop_config.json`'s `mcpServers` object:

```json
{
  "mcpServers": {
    "lendtrak": {
      "command": "node",
      "args": ["/path/to/lendtrak-mcp/index.js"],
      "env": {
        "LENDTRAK_API_KEY": "your-key-here"
      }
    }
  }
}
```

`LENDTRAK_API_URL` is optional and defaults to `https://app.lendtrak.app` — only set it if you're pointing at a non-default environment.

## Tools

- `list_loans` — every active loan in your account.
- `get_loan` — full detail on one loan (pass its `loan_id`).
- `list_loan_payments` — every payment recorded on one loan.
- `record_payment` — records a new payment against a loan (date, amount, optional note).
- `set_payment_posted` — marks a payment posted or unposted.
- `list_loan_notes` — every note on one loan.
- `create_loan_note` — adds a new note to one loan.
- `list_deal_requests` — every Deal Analyzer submission awaiting or past review.

Revoke a key any time from the same Settings > API Access page — it stops working immediately, on either the hosted or local connection.

## Running the hosted server yourself (maintainers)

`http-server.js` is the Streamable HTTP entry point behind `https://app.lendtrak.app/mcp` — it builds a fresh server per request using whatever API key arrives in that request's `Authorization` header, instead of the fixed `LENDTRAK_API_KEY` that `index.js` reads from the environment.

```
npm run start:http
```

Config (environment variables): `PORT` (default `3001`, binds to `127.0.0.1` only — nginx terminates TLS and proxies `/mcp` to it), `LENDTRAK_API_URL`, and `MCP_ALLOWED_HOSTS` (comma-separated Host-header allowlist for DNS-rebinding protection, defaults to `app.lendtrak.app,localhost,127.0.0.1`).
