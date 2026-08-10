import { Type } from "typebox";
export declare const weftConfigSchema: Type.TObject<{
    hub: Type.TOptional<Type.TString>;
    keyPath: Type.TOptional<Type.TString>;
    model: Type.TOptional<Type.TString>;
    timeoutMs: Type.TOptional<Type.TInteger>;
    submitTimeoutMs: Type.TOptional<Type.TInteger>;
}>;
export interface ResolvedConfig {
    hub: string;
    keyPath: string;
    model: string;
    timeoutMs: number;
    submitTimeoutMs: number;
}
export declare function resolveConfig(raw: unknown): ResolvedConfig;
