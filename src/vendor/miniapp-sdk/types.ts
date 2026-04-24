import type { LaunchMode, LaunchTokenPayload } from "@digesty/miniapp-protocol";
import type { MiniAppAuthError } from "./errors";

export interface MiniAppClientConfig {
  appID: string;
  apiURL?: string;
  digestyOrigin?: string;
  getLaunchURL?: LaunchURLResolver;
  storage?: StorageAdapter;
  autoRefresh?: boolean;
}

export interface LaunchURLParams {
  appID: string;
  codeChallenge: string;
  digestyOrigin: string;
}

export type LaunchURLResolver = (params: LaunchURLParams) => string;

export interface StorageAdapter {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface MiniAppState {
  status: "idle" | "loading" | "authenticated" | "error";
  mode: LaunchMode | null;
  claims: LaunchTokenPayload | null;
  token: string | null;
  expiresAt: number | null;
  isRefreshing: boolean;
  error: MiniAppAuthError | null;
}

export type TokenUpdateSource = "init" | "refresh" | "exchange" | "restore";

export interface TokenUpdateEvent {
  token: string;
  claims: LaunchTokenPayload;
  mode: LaunchMode;
  source: TokenUpdateSource;
}

export interface LaunchReadyMessage {
  type: "digesty.launch.ready";
  correlationID: string;
  appID: string;
}

export interface LaunchAckMessage {
  type: "digesty.launch.ack";
  correlationID: string;
  appID: string;
}

export interface LaunchRefreshRequest {
  type: "digesty.launch.refresh-request";
  correlationID: string;
}

export interface LaunchRefreshResponse {
  type: "digesty.launch.refresh-response";
  correlationID: string;
  token: string;
  claims: LaunchTokenPayload;
}

export interface LaunchRefreshError {
  type: "digesty.launch.refresh-error";
  correlationID: string;
  code: string;
  status: number;
  message: string;
  reason?: string;
}

export type LaunchMessage =
  | LaunchReadyMessage
  | LaunchRefreshRequest
  | LaunchAckMessage
  | LaunchRefreshResponse
  | LaunchRefreshError;

export interface MiniAppClient {
  initEmbedded(): Promise<void>;
  requestRefresh(): Promise<void>;
  startDirectLaunch(): Promise<void>;
  handleCallback(): Promise<void>;
  getToken(): string | null;
  getClaims(): LaunchTokenPayload | null;
  isTokenExpired(): boolean;
  getState(): MiniAppState;
  onTokenUpdate(cb: (event: TokenUpdateEvent) => void): () => void;
  restoreSession(): boolean;
  clearSession(): void;
  subscribe(listener: (state: MiniAppState) => void): () => void;
  destroy(): void;
}
