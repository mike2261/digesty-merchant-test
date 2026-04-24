export type MiniAppAuthErrorCode =
  | "auth_failed"
  | "app_unavailable"
  | "missing_verifier"
  | "consent_required"
  | "init_failed"
  | "handshake_timeout"
  | "refresh_timeout"
  | "refresh_failed"
  | "exchange_failed"
  | "unknown";

export class MiniAppAuthError extends Error {
  code: MiniAppAuthErrorCode;
  httpStatus: number | null;
  rawCode: string | null;
  rawMessage: string | null;
  reason: string | null;

  constructor(
    code: MiniAppAuthErrorCode,
    message: string,
    opts?: {
      httpStatus?: number | null;
      rawCode?: string | null;
      rawMessage?: string | null;
      reason?: string | null;
    },
  ) {
    super(message);
    this.name = "MiniAppAuthError";
    this.code = code;
    this.httpStatus = opts?.httpStatus ?? null;
    this.rawCode = opts?.rawCode ?? null;
    this.rawMessage = opts?.rawMessage ?? null;
    this.reason = opts?.reason ?? null;
  }

  get retryable(): boolean {
    return this.code === "exchange_failed";
  }

  get requiresConsent(): boolean {
    return this.code === "consent_required";
  }

  get requiresRelaunch(): boolean {
    return (
      this.code === "missing_verifier" ||
      this.code === "app_unavailable" ||
      (this.code === "auth_failed" && this.httpStatus === 422)
    );
  }

  get requiresLogin(): boolean {
    return this.code === "refresh_timeout" || (this.code === "refresh_failed" && this.httpStatus === 401);
  }
}
