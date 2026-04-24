import type { LaunchTokenPayload } from "@digesty/miniapp-protocol";
import { handleCallback as handleCallbackFlow, startDirectLaunch as startDirectLaunchFlow } from "./direct";
import { parseEmbedToken, performHandshake, requestRefresh as requestEmbedRefresh } from "./embed";
import { MiniAppAuthError } from "./errors";
import { createLocalStorageAdapter, createSessionStorageAdapter, sessionKey } from "./storage";
import { type ParsedToken, parseTokenPayload, validateTokenClaims } from "./token";
import type {
  LaunchURLResolver,
  MiniAppClient,
  MiniAppClientConfig,
  MiniAppState,
  StorageAdapter,
  TokenUpdateEvent,
  TokenUpdateSource,
} from "./types";

const DEFAULT_DIGESTY_ORIGIN = "https://digesty.vn";
const DEFAULT_API_URL = "https://worker.digesty.vn";

function createInitialState(): MiniAppState {
  return {
    status: "idle",
    mode: null,
    claims: null,
    token: null,
    expiresAt: null,
    isRefreshing: false,
    error: null,
  };
}

export function createMiniAppClient(config: MiniAppClientConfig): MiniAppClient {
  const apiURL = config.apiURL ?? DEFAULT_API_URL;
  const digestyOrigin = config.digestyOrigin ?? DEFAULT_DIGESTY_ORIGIN;
  const getLaunchURL: LaunchURLResolver | undefined = config.getLaunchURL;

  let _pkceStorage: StorageAdapter | undefined;
  let _sessionStore: StorageAdapter | undefined;
  function getPkceStorage(): StorageAdapter {
    if (_pkceStorage === undefined) {
      _pkceStorage = config.storage ?? createSessionStorageAdapter();
    }
    return _pkceStorage;
  }
  function getSessionStore(): StorageAdapter {
    if (_sessionStore === undefined) {
      _sessionStore = createLocalStorageAdapter();
    }
    return _sessionStore;
  }

  let state: MiniAppState = createInitialState();
  let destroyed = false;
  let operationVersion = 0;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let expiryTimer: ReturnType<typeof setTimeout> | null = null;

  const tokenUpdateSubscribers = new Set<(event: TokenUpdateEvent) => void>();
  const stateSubscribers = new Set<(state: MiniAppState) => void>();

  function setState(partial: Partial<MiniAppState>): void {
    state = { ...state, ...partial };
    for (const listener of stateSubscribers) {
      listener(state);
    }
  }

  function notifyTokenUpdate(parsed: ParsedToken, source: TokenUpdateSource): void {
    const event: TokenUpdateEvent = {
      token: parsed.token,
      claims: parsed.claims,
      mode: parsed.claims.mode,
      source,
    };
    for (const cb of tokenUpdateSubscribers) {
      cb(event);
    }
  }

  function clearExpiryTimer(): void {
    if (expiryTimer !== null) {
      clearTimeout(expiryTimer);
      expiryTimer = null;
    }
  }

  function scheduleExpiryTransition(expMs: number): void {
    clearExpiryTimer();
    const delay = expMs - Date.now();
    if (delay <= 0) return;
    expiryTimer = setTimeout(() => {
      if (state.mode === "direct") {
        try {
          getSessionStore().remove(sessionKey(config.appID));
        } catch {}
      }
      setState({
        status: "error",
        error: new MiniAppAuthError("init_failed", "Token expired"),
        token: null,
        claims: null,
        expiresAt: null,
      });
    }, delay);
  }

  function setAuthenticated(parsed: ParsedToken, source: TokenUpdateSource): void {
    const expMs = parsed.claims.exp * 1000;
    if (Date.now() >= expMs) {
      throw new MiniAppAuthError("init_failed", "Token is already expired");
    }
    setState({
      status: "authenticated",
      mode: parsed.claims.mode,
      claims: parsed.claims,
      token: parsed.token,
      expiresAt: expMs,
      isRefreshing: false,
      error: null,
    });
    if (parsed.claims.mode === "direct") {
      try {
        getSessionStore().set(sessionKey(config.appID), parsed.token);
      } catch {
        // storage blocked or quota exceeded — auth still succeeds in-memory
      }
    }
    scheduleExpiryTransition(expMs);
    notifyTokenUpdate(parsed, source);
  }

  function scheduleAutoRefresh(claims: LaunchTokenPayload): void {
    if (!config.autoRefresh) return;
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const ttl = claims.exp - nowSec;
    if (ttl <= 0) return;
    const delayMs = ttl * 0.8 * 1000;
    refreshTimer = setTimeout(() => {
      client.requestRefresh().catch(() => {
        // error already set in state by requestRefresh
      });
    }, delayMs);
  }

  function clearRefreshTimer(): void {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  }

  function assertNotEmbeddedContext(): void {
    if (window.parent !== window) {
      throw new MiniAppAuthError("init_failed", "Direct launch is not available in embedded context");
    }
  }

  let pendingOperation: (() => void) | null = null;

  function registerCleanup(cleanup: () => void): void {
    pendingOperation = cleanup;
  }

  function clearPendingOperation(): void {
    if (pendingOperation !== null) {
      pendingOperation();
      pendingOperation = null;
    }
    operationVersion++;
  }

  const client: MiniAppClient = {
    async initEmbedded(): Promise<void> {
      if (destroyed) return;
      if (pendingOperation !== null) {
        throw new MiniAppAuthError("init_failed", "Another operation is already in progress");
      }
      const version = operationVersion;
      setState({ status: "loading" });
      try {
        const parsed = parseEmbedToken(config.appID);
        await performHandshake(config.appID, digestyOrigin, registerCleanup);
        if (version !== operationVersion) {
          throw new MiniAppAuthError("init_failed", "Operation cancelled");
        }
        pendingOperation = null;
        setAuthenticated(parsed, "init");
        scheduleAutoRefresh(parsed.claims);
      } catch (err) {
        const error =
          err instanceof MiniAppAuthError ? err : new MiniAppAuthError("init_failed", "Embed initialization failed");
        if (version !== operationVersion) throw error;
        pendingOperation = null;
        setState({ status: "error", error });
        throw error;
      }
    },

    async requestRefresh(): Promise<void> {
      if (destroyed) return;
      if (pendingOperation !== null) {
        throw new MiniAppAuthError("refresh_failed", "Another operation is already in progress");
      }
      const version = operationVersion;
      setState({ isRefreshing: true, error: null });
      try {
        const result = await requestEmbedRefresh(config.appID, digestyOrigin, registerCleanup);
        if (version !== operationVersion) {
          throw new MiniAppAuthError("refresh_failed", "Operation cancelled");
        }
        pendingOperation = null;
        setAuthenticated(result, "refresh");
        scheduleAutoRefresh(result.claims);
      } catch (err) {
        const error = err instanceof MiniAppAuthError ? err : new MiniAppAuthError("refresh_failed", "Refresh failed");
        if (version !== operationVersion) throw error;
        pendingOperation = null;
        setState({ isRefreshing: false, error });
        throw error;
      }
    },

    async startDirectLaunch(): Promise<void> {
      if (destroyed) return;
      assertNotEmbeddedContext();
      await startDirectLaunchFlow(config.appID, digestyOrigin, getPkceStorage(), getLaunchURL);
    },

    async handleCallback(): Promise<void> {
      if (destroyed) return;
      assertNotEmbeddedContext();
      setState({ status: "loading" });
      try {
        const parsed = await handleCallbackFlow(config.appID, apiURL, getPkceStorage());
        setAuthenticated(parsed, "exchange");
      } catch (err) {
        const error =
          err instanceof MiniAppAuthError ? err : new MiniAppAuthError("exchange_failed", "Exchange failed");
        setState({ status: "error", error });
        throw error;
      }
    },

    getToken(): string | null {
      return state.token;
    },

    getClaims(): LaunchTokenPayload | null {
      return state.claims;
    },

    isTokenExpired(): boolean {
      if (state.expiresAt === null) return true;
      return Date.now() >= state.expiresAt;
    },

    getState(): MiniAppState {
      return state;
    },

    onTokenUpdate(cb: (event: TokenUpdateEvent) => void): () => void {
      tokenUpdateSubscribers.add(cb);
      return () => {
        tokenUpdateSubscribers.delete(cb);
      };
    },

    subscribe(listener: (state: MiniAppState) => void): () => void {
      stateSubscribers.add(listener);
      return () => {
        stateSubscribers.delete(listener);
      };
    },

    restoreSession(): boolean {
      if (destroyed) return false;
      let token: string | null;
      try {
        token = getSessionStore().get(sessionKey(config.appID));
      } catch {
        return false;
      }
      if (token === null) return false;
      try {
        const parsed = parseTokenPayload(token);
        validateTokenClaims(parsed.claims, config.appID, "direct");
        setAuthenticated(parsed, "restore");
        return true;
      } catch {
        try {
          getSessionStore().remove(sessionKey(config.appID));
        } catch {
          // best-effort
        }
        return false;
      }
    },

    clearSession(): void {
      try {
        getSessionStore().remove(sessionKey(config.appID));
      } catch {
        // best-effort
      }
      if (state.mode === "embed") return;
      clearRefreshTimer();
      clearExpiryTimer();
      clearPendingOperation();
      setState(createInitialState());
    },

    destroy(): void {
      destroyed = true;
      clearRefreshTimer();
      clearExpiryTimer();
      clearPendingOperation();
      setState(createInitialState());
      tokenUpdateSubscribers.clear();
      stateSubscribers.clear();
    },
  };

  return client;
}
