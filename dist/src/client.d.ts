import type { ResolvedConfig } from "./config.js";
export declare class WeftError extends Error {
}
/**
 * Signing client for a weftd hub.
 *
 * Every write follows the same three-step flow the browser console uses:
 * POST /prepare (the hub canonicalizes the object and returns the 32-byte
 * digest to sign) → sign locally → POST /submit with the signature. The hub
 * verifies before storing, so it never needs — and never receives — the key.
 */
export declare class WeftClient {
    private cfg;
    private seed;
    private capability;
    constructor(cfg: ResolvedConfig);
    /** The raw 32-byte Ed25519 seed, wrapped as a PKCS#8 key object. */
    private privateKey;
    publicKeyHex(): string;
    private signDigest;
    private get;
    private post;
    /** /prepare → sign → /submit. Byte strings cross as "hex:<hex>". */
    publish(type: string, body: Record<string, unknown>, auth?: string): Promise<string>;
    status(): Promise<{
        repo: string | null;
        trunk_seq: number;
        queued: number;
        pending: unknown[];
    }>;
    intents(): Promise<unknown[]>;
    workspace(): Promise<WorkspaceResponse>;
    provenance(change: string): Promise<unknown>;
    log(): Promise<LogResponse>;
    pendingApprovals(): Promise<{
        pending: PendingEntry[];
    }>;
    hasCapability(action: string): Promise<boolean>;
    /** Find a live capability delegated to this key — the onboarding hint. */
    findCapability(action: string): Promise<string>;
}
export interface WorkspaceFile {
    content: string;
    digest: string;
    fid: [string, number];
    instruction: boolean;
    line_ids: [string, number][];
}
export interface WorkspaceResponse {
    seq: number;
    files: Record<string, WorkspaceFile>;
}
export interface LogEntry {
    seq: number;
    landing: string;
    changes: {
        oid: string;
        model: string;
        message: string;
    }[];
}
export interface LogResponse {
    log: LogEntry[];
    rejects: unknown[];
    queued: number;
}
export interface PendingEntry {
    manifest: string;
    need: number;
    have: number;
    changes: {
        oid: string;
        model: string;
        message: string;
    }[];
}
