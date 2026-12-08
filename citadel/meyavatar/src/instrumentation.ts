/**
 * OpenTelemetry for the MCP route — one span per MCP message, read by
 * Vercel's MCP observability: calls by tool, method, client and outcome,
 * failures by reason, latency. Arguments, results and user ids are never
 * recorded by mcp-handler; only method, tool, client, outcome and timing.
 */
import { registerMcpOTel } from "mcp-handler/otel";

export function register() {
  registerMcpOTel();
}
