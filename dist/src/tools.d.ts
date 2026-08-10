import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import { type WeftClient } from "./client.js";
import type { ResolvedConfig } from "./config.js";
/**
 * Five tools that cover the agent's whole loop. `weft_submit` does the
 * position→identity translation: agents edit line NUMBERS and never touch
 * Weft's internal line identities.
 */
export declare function registerWeftTools(api: OpenClawPluginApi, client: WeftClient, cfg: ResolvedConfig): void;
