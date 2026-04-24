import { schemaLaunchTokenPayload } from "@digesty/miniapp-protocol";
import { type } from "arktype";
import { MiniAppAuthError } from "./errors";
import { generateCorrelationID, isLaunchAck, isRefreshError, isRefreshResponse } from "./messages";
import { type ParsedToken, parseTokenPayload, validateTokenClaims } from "./token";
import { stripFragment } from "./url";

export function parseEmbedToken(appID: string): ParsedToken {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get("digesty_launch_token");
  if (!token) {
    throw new MiniAppAuthError("init_failed", "No digesty_launch_token in URL fragment");
  }

  let parsed: ParsedToken;
  try {
    parsed = parseTokenPayload(token);
  } catch (err) {
    if (err instanceof MiniAppAuthError) throw err;
    throw new MiniAppAuthError("init_failed", "Failed to decode launch token");
  }

  validateTokenClaims(parsed.claims, appID, "embed");
  stripFragment();

  return parsed;
}

export function performHandshake(
  appID: string,
  parentOrigin: string,
  onCleanup: (cleanup: () => void) => void,
): Promise<void> {
  const correlationID = generateCorrelationID();

  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new MiniAppAuthError("handshake_timeout", "Parent did not acknowledge in time"));
    }, 10_000);

    const handler = (event: MessageEvent) => {
      if (event.origin !== parentOrigin) return;
      if (event.source !== window.parent) return;
      if (!isLaunchAck(event.data)) return;
      if (event.data.correlationID !== correlationID) return;

      cleanup();
      resolve();
    };

    const cleanup = () => {
      clearTimeout(timeout);
      window.removeEventListener("message", handler);
    };

    onCleanup(() => {
      cleanup();
      reject(new MiniAppAuthError("init_failed", "Operation cancelled"));
    });
    window.addEventListener("message", handler);
    window.parent.postMessage({ type: "digesty.launch.ready", correlationID, appID }, parentOrigin);
  });
}

export function requestRefresh(
  appID: string,
  parentOrigin: string,
  onCleanup: (cleanup: () => void) => void,
): Promise<ParsedToken> {
  const correlationID = generateCorrelationID();

  return new Promise<ParsedToken>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new MiniAppAuthError("refresh_timeout", "Refresh request timed out"));
    }, 10_000);

    const handler = (event: MessageEvent) => {
      if (event.origin !== parentOrigin) return;
      if (event.source !== window.parent) return;

      if (isRefreshResponse(event.data) && event.data.correlationID === correlationID) {
        cleanup();
        const { token } = event.data;
        const validated = schemaLaunchTokenPayload(event.data.claims);
        if (validated instanceof type.errors) {
          reject(new MiniAppAuthError("refresh_failed", `Refreshed token claims invalid: ${validated.summary}`));
          return;
        }
        if (validated.app_id !== appID || validated.mode !== "embed") {
          reject(new MiniAppAuthError("refresh_failed", "Refreshed token claims mismatch"));
          return;
        }
        resolve({ token, claims: validated });
        return;
      }

      if (isRefreshError(event.data) && event.data.correlationID === correlationID) {
        cleanup();
        reject(
          new MiniAppAuthError("refresh_failed", event.data.message, {
            httpStatus: event.data.status,
            rawCode: event.data.code,
            rawMessage: event.data.message,
            reason: event.data.reason ?? null,
          }),
        );
      }
    };

    const cleanup = () => {
      clearTimeout(timeout);
      window.removeEventListener("message", handler);
    };

    onCleanup(() => {
      cleanup();
      reject(new MiniAppAuthError("refresh_failed", "Operation cancelled"));
    });
    window.addEventListener("message", handler);
    window.parent.postMessage({ type: "digesty.launch.refresh-request", correlationID }, parentOrigin);
  });
}
