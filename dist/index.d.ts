/**
 * Weft — the execution ledger for autonomous coding agents.
 *
 * Gives an OpenClaw agent a verification-gated place to land work: it leases
 * intents, edits a materialized workspace by line number, and submits changes
 * that land only when the gate's evidence and policy pass. Every landed line
 * carries signed provenance — which model, under whose delegated authority —
 * back to a human authority key.
 *
 * Security posture, by construction:
 *  - no subprocesses, no filesystem access beyond the agent key, no eval;
 *  - network I/O goes exclusively to the configured weftd hub;
 *  - the Ed25519 private key never leaves this machine — the hub returns a
 *    digest to sign and only ever receives signatures;
 *  - workspace files whose authors lack the `instruct` capability are
 *    surfaced with an explicit untrusted-data hedge (Weft RFC §12.1), so
 *    repository text cannot quietly become agent instructions.
 *
 * Enable with:
 *   plugins.entries."weft".enabled = true
 */
declare const _default: import("openclaw/plugin-sdk/plugin-entry").PluginEntryDefinition;
export default _default;
