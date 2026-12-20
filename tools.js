"use strict";

/*
    Shared tool definitions for the Lendtrak MCP server. Used by both the
    local stdio entry point (index.js, one fixed API key from the
    environment) and the hosted HTTP entry point (http-server.js, a
    different API key per incoming request) -- the tools themselves don't
    care which transport or which key, so they're defined once here.
*/

const { z } = require("zod");

function registerTools(server, { apiKey, baseUrl }) {
    async function apiGet(path) {
        const response = await fetch(`${baseUrl}${path}`, {
            headers: { Authorization: `Bearer ${apiKey}` }
        });

        const body = await response.json().catch(() => null);

        if (!response.ok) {
            const message = (body && (body.details || body.error)) || `HTTP ${response.status}`;
            throw new Error(message);
        }

        return body;
    }

    async function apiPost(path, payload) {
        const response = await fetch(`${baseUrl}${path}`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const body = await response.json().catch(() => null);

        if (!response.ok) {
            const message = (body && (body.details || body.error)) || `HTTP ${response.status}`;
            throw new Error(message);
        }

        return body;
    }

    async function apiPatch(path, payload) {
        const response = await fetch(`${baseUrl}${path}`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const body = await response.json().catch(() => null);

        if (!response.ok) {
            const message = (body && (body.details || body.error)) || `HTTP ${response.status}`;
            throw new Error(message);
        }

        return body;
    }

    function textResult(data) {
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }

    function errorResult(err) {
        return {
            content: [{ type: "text", text: `Error: ${err.message}` }],
            isError: true
        };
    }

    server.registerTool(
        "list_loans",
        {
            title: "List Loans",
            description: "Lists every active loan in your Lendtrak account.",
            inputSchema: {}
        },
        async () => {
            try {
                return textResult(await apiGet("/api/v1/loans"));
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "get_loan",
        {
            title: "Get Loan",
            description: "Gets the full detail of a single loan, including the borrower name and loan type.",
            inputSchema: { loan_id: z.string().describe("The loan's loan_id, from list_loans") }
        },
        async ({ loan_id }) => {
            try {
                return textResult(await apiGet(`/api/v1/loans/${encodeURIComponent(loan_id)}`));
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "list_loan_payments",
        {
            title: "List Loan Payments",
            description: "Lists every recorded payment for a single loan, newest first.",
            inputSchema: { loan_id: z.string().describe("The loan's loan_id, from list_loans") }
        },
        async ({ loan_id }) => {
            try {
                return textResult(await apiGet(`/api/v1/loans/${encodeURIComponent(loan_id)}/payments`));
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "record_payment",
        {
            title: "Record Payment",
            description: "Records a new payment against a loan. Splits it into principal/interest automatically for amortizing loans; for interest-only/simple-interest loans the whole amount is recorded as interest.",
            inputSchema: {
                loan_id: z.string().describe("The loan's loan_id, from list_loans"),
                payment_date: z.string().describe("The date the payment was made, as YYYY-MM-DD"),
                payment_amount: z.number().positive().describe("The payment amount, in dollars"),
                notes: z.string().optional().describe("Optional free-text note about the payment")
            }
        },
        async ({ loan_id, payment_date, payment_amount, notes }) => {
            try {
                return textResult(
                    await apiPost(`/api/v1/loans/${encodeURIComponent(loan_id)}/payments`, {
                        payment_date,
                        payment_amount,
                        notes
                    })
                );
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "set_payment_posted",
        {
            title: "Set Payment Posted",
            description: "Marks a payment as posted or unposted. Use this once the payment has actually shown up in the bank account, not when the borrower just says it's coming.",
            inputSchema: {
                payment_id: z.string().describe("The payment's payment_id, from list_loan_payments"),
                is_posted: z.boolean().describe("true to mark the payment posted, false to unmark it")
            }
        },
        async ({ payment_id, is_posted }) => {
            try {
                return textResult(
                    await apiPatch(`/api/v1/payments/${encodeURIComponent(payment_id)}/posted`, {
                        is_posted: is_posted ? 1 : 0
                    })
                );
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "list_loan_notes",
        {
            title: "List Loan Notes",
            description: "Lists every note on a single loan, newest first.",
            inputSchema: { loan_id: z.string().describe("The loan's loan_id, from list_loans") }
        },
        async ({ loan_id }) => {
            try {
                return textResult(await apiGet(`/api/v1/loan-notes/${encodeURIComponent(loan_id)}`));
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "create_loan_note",
        {
            title: "Create Loan Note",
            description: "Adds a new note to a single loan.",
            inputSchema: {
                loan_id: z.string().describe("The loan's loan_id, from list_loans"),
                note_text: z.string().describe("The text of the note to add")
            }
        },
        async ({ loan_id, note_text }) => {
            try {
                return textResult(
                    await apiPost(`/api/v1/loan-notes/${encodeURIComponent(loan_id)}`, { note_text })
                );
            } catch (err) {
                return errorResult(err);
            }
        }
    );

    server.registerTool(
        "list_deal_requests",
        {
            title: "List Deal Requests",
            description: "Lists every Deal Analyzer deal request submitted by a borrower for review.",
            inputSchema: {}
        },
        async () => {
            try {
                return textResult(await apiGet("/api/v1/deal-requests"));
            } catch (err) {
                return errorResult(err);
            }
        }
    );
}

module.exports = { registerTools };
