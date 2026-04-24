import type { LaunchTokenPayload } from "@digesty/miniapp-protocol";
import { schemaLaunchTokenPayload } from "@digesty/miniapp-protocol";
import { type } from "arktype";
import { MiniAppAuthError } from "./errors";

const utf8Decoder = new TextDecoder();

export interface ParsedToken {
  token: string;
  claims: LaunchTokenPayload;
}

export function parseTokenPayload(token: string): ParsedToken {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new MiniAppAuthError("init_failed", "Malformed token: expected 3 parts");
  }
  const payload = parts[1];
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = utf8Decoder.decode(bytes);
  const parsed: unknown = JSON.parse(json);
  const claims = schemaLaunchTokenPayload(parsed);
  if (claims instanceof type.errors) {
    throw new MiniAppAuthError("init_failed", `Token payload invalid: ${claims.summary}`);
  }
  return { token, claims };
}

export function validateTokenClaims(
  claims: LaunchTokenPayload,
  expectedAppID: string,
  expectedMode: "embed" | "direct",
): void {
  if (claims.app_id !== expectedAppID) {
    throw new MiniAppAuthError("init_failed", `Token app_id mismatch: expected ${expectedAppID}, got ${claims.app_id}`);
  }
  if (claims.mode !== expectedMode) {
    throw new MiniAppAuthError("init_failed", `Token mode mismatch: expected ${expectedMode}, got ${claims.mode}`);
  }
}
