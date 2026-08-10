import { createPrivateKey, createPublicKey, generateKeyPairSync, sign as edSign, } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync, chmodSync } from "node:fs";
import { dirname } from "node:path";
export class WeftError extends Error {
}
const DER_PRIV_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
const DER_PUB_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
/**
 * Signing client for a weftd hub.
 *
 * Every write follows the same three-step flow the browser console uses:
 * POST /prepare (the hub canonicalizes the object and returns the 32-byte
 * digest to sign) → sign locally → POST /submit with the signature. The hub
 * verifies before storing, so it never needs — and never receives — the key.
 */
export class WeftClient {
    cfg;
    seed;
    capability = null;
    constructor(cfg) {
        this.cfg = cfg;
        this.seed = loadOrCreateSeed(cfg.keyPath);
    }
    /** The raw 32-byte Ed25519 seed, wrapped as a PKCS#8 key object. */
    privateKey() {
        return createPrivateKey({
            key: Buffer.concat([DER_PRIV_PREFIX, this.seed]),
            format: "der",
            type: "pkcs8",
        });
    }
    publicKeyHex() {
        const der = createPublicKey(this.privateKey()).export({
            format: "der",
            type: "spki",
        });
        return der.subarray(DER_PUB_PREFIX.length).toString("hex");
    }
    signDigest(digest) {
        return edSign(null, digest, this.privateKey()).toString("hex");
    }
    async get(path) {
        const res = await fetch(`${this.cfg.hub}${path}`, {
            signal: AbortSignal.timeout(this.cfg.timeoutMs),
        });
        if (!res.ok)
            throw new WeftError(`GET ${path} → ${res.status}`);
        return (await res.json());
    }
    async post(path, body) {
        const res = await fetch(`${this.cfg.hub}${path}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(this.cfg.timeoutMs),
        });
        const text = await res.text();
        if (!res.ok)
            throw new WeftError(`${path}: ${text.slice(0, 200)}`);
        return JSON.parse(text);
    }
    /** /prepare → sign → /submit. Byte strings cross as "hex:<hex>". */
    async publish(type, body, auth) {
        const policy = await this.get("/policy");
        if (!policy.repo) {
            throw new WeftError("hub has no repository yet — create one in the console");
        }
        const env = {
            repo: `hex:${policy.repo}`,
            type,
            ts: Date.now(),
            author: `hex:${this.publicKeyHex()}`,
            auth: auth ? `hex:${auth}` : null,
            body,
        };
        const prep = await this.post("/prepare", env);
        env.sig = `hex:${this.signDigest(Buffer.from(prep.payload, "hex"))}`;
        return (await this.post("/submit", env)).oid;
    }
    async status() {
        const [policy, heads, log, pending] = await Promise.all([
            this.get("/policy"),
            this.get("/heads"),
            this.get("/log"),
            this.get("/pending"),
        ]);
        return {
            repo: policy.repo,
            trunk_seq: heads.seq,
            queued: log.queued,
            pending: pending.pending,
        };
    }
    async intents() {
        return (await this.get("/intents")).intents;
    }
    async workspace() {
        return this.get("/workspace");
    }
    async provenance(change) {
        return this.get(`/provenance/${change}`);
    }
    async log() {
        return this.get("/log");
    }
    async pendingApprovals() {
        return this.get("/pending");
    }
    async hasCapability(action) {
        try {
            await this.findCapability(action);
            return true;
        }
        catch {
            return false;
        }
    }
    /** Find a live capability delegated to this key — the onboarding hint. */
    async findCapability(action) {
        if (this.capability)
            return this.capability;
        const { caps } = await this.get("/caps");
        const mine = caps.find((c) => c.audience === this.publicKeyHex() &&
            !c.revoked &&
            c.exp > Date.now() &&
            c.actions.includes(action));
        if (!mine) {
            throw new WeftError(`no live capability granting '${action}' is delegated to this agent key ` +
                `(${this.publicKeyHex()}). Ask a human to open the Weft console → ` +
                `Access → mint a Contributor capability for that key.`);
        }
        this.capability = mine.oid;
        return mine.oid;
    }
}
function loadOrCreateSeed(path) {
    if (existsSync(path)) {
        return Buffer.from(readFileSync(path, "utf8").trim(), "hex");
    }
    const { privateKey } = generateKeyPairSync("ed25519");
    const der = privateKey.export({ format: "der", type: "pkcs8" });
    const seed = der.subarray(der.length - 32);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, seed.toString("hex"), "utf8");
    try {
        chmodSync(path, 0o600);
    }
    catch {
        /* best effort — a no-op on Windows */
    }
    return seed;
}
