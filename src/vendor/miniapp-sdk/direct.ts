import { schemaLaunchTokenPayload } from "@digesty/miniapp-protocol";
import { type } from "arktype";
import { MiniAppAuthError } from "./errors";
import { deriveCodeChallenge, generateCodeVerifier } from "./pkce";
import { storageKey } from "./storage";
import type { ParsedToken } from "./token";
import type { LaunchURLParams, LaunchURLResolver, StorageAdapter } from "./types";
import { stripQueryParam } from "./url";

function normalizeExchangeError(
  status: number,
  body: { code?: string; reason?: string; message?: string },
): MiniAppAuthError {
  const rawCode = body.code ?? null;
  const rawMessage = body.message ?? null;
  const reason = body.reason ?? null;

  if (status === 422 && reason === "consent_required") {
    return new MiniAppAuthError("consent_required", rawMessage ?? "User consent required", {
      httpStatus: status,
      rawCode,
      rawMessage,
      reason,
    });
  }
  if (status === 401 || status === 422) {
    const fallback = status === 401 ? "Authentication failed" : "Validation failed";
    return new MiniAppAuthError("auth_failed", rawMessage ?? fallback, {
      httpStatus: status,
      rawCode,
      rawMessage,
      reason,
    });
  }
  if (status === 404) {
    return new MiniAppAuthError("app_unavailable", rawMessage ?? "App not found or disabled", {
      httpStatus: status,
      rawCode,
      rawMessage,
      reason,
    });
  }
  return new MiniAppAuthError("exchange_failed", rawMessage ?? `Exchange failed (${status})`, {
    httpStatus: status,
    rawCode,
    rawMessage,
    reason,
  });
}

function defaultGetLaunchURL({ appID, codeChallenge, digestyOrigin }: LaunchURLParams): string {
  return `${digestyOrigin}/apps/${appID}/launch?code_challenge=${encodeURIComponent(codeChallenge)}`;
}

export async function startDirectLaunch(
  appID: string,
  digestyOrigin: string,
  storage: StorageAdapter,
  getLaunchURL: LaunchURLResolver = defaultGetLaunchURL,
): Promise<void> {
  const verifier = generateCodeVerifier();
  const challenge = await deriveCodeChallenge(verifier);
  storage.set(storageKey(appID), verifier);
  const url = getLaunchURL({ appID, codeChallenge: challenge, digestyOrigin });
  window.location.assign(url);
}

export async function handleCallback(appID: string, apiURL: string, storage: StorageAdapter): Promise<ParsedToken> {
  const params = new URLSearchParams(window.location.search);
  const launchCode = params.get("launch_code");

  if (launchCode === null) {
    throw new MiniAppAuthError("init_failed", "No launch_code in URL");
  }

  const key = storageKey(appID);
  const codeVerifier = storage.get(key);

  if (codeVerifier === null) {
    stripQueryParam("launch_code");
    throw new MiniAppAuthError("missing_verifier", "No code_verifier found in sessionStorage");
  }

  let response: Response;
  try {
    response = await fetch(`${apiURL}/api/v2/app-auth/apps/${appID}/launch/exchange`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ launch_code: launchCode, code_verifier: codeVerifier }),
    });
  } catch {
    throw new MiniAppAuthError("exchange_failed", "Network error during exchange");
  }

  if (!response.ok) {
    let body: { code?: string; reason?: string; message?: string } = {};
    try {
      body = await response.json();
    } catch {}
    const error = normalizeExchangeError(response.status, body);
    if (!error.retryable) {
      storage.remove(key);
      stripQueryParam("launch_code");
    }
    throw error;
  }

  const result: { data: { launch_token: string; claims: unknown } } = await response.json();
  const token = result.data.launch_token;
  const claims = schemaLaunchTokenPayload(result.data.claims);

  if (claims instanceof type.errors) {
    throw new MiniAppAuthError("exchange_failed", `Exchange response claims invalid: ${claims.summary}`);
  }

  if (claims.app_id !== appID) {
    throw new MiniAppAuthError("exchange_failed", `Token app_id mismatch: expected ${appID}, got ${claims.app_id}`);
  }

  if (claims.mode !== "direct") {
    throw new MiniAppAuthError("exchange_failed", `Token mode mismatch: expected direct, got ${claims.mode}`);
  }

  storage.remove(key);
  stripQueryParam("launch_code");

  return { token, claims };
}
