import { createMiniAppClient, type MiniAppClient, type MiniAppClientConfig } from "@digesty/miniapp-sdk";
import { createContext, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface MiniAppContextValue {
  client: MiniAppClient;
  ready: boolean;
  isBootstrapping: boolean;
  retryBootstrap: () => Promise<void>;
}

export const MiniAppContext = createContext<MiniAppContextValue | null>(null);

export interface MiniAppProviderProps {
  config: MiniAppClientConfig;
  bootstrap?: "auto" | "manual";
  children: ReactNode;
}

export function MiniAppProvider({ config, bootstrap = "auto", children }: MiniAppProviderProps) {
  const configRef = useRef(config);
  const bootstrapModeRef = useRef(bootstrap);

  const clientRef = useRef<MiniAppClient | null>(null);
  if (clientRef.current === null) {
    clientRef.current = createMiniAppClient(configRef.current);
  }
  const client = clientRef.current;

  const [ready, setReady] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const inflightRef = useRef<Promise<void> | null>(null);

  const runBootstrap = useCallback((): Promise<void> => {
    if (inflightRef.current !== null) {
      return inflightRef.current;
    }

    const promise = (async () => {
      setIsBootstrapping(true);
      try {
        if (window.location.hash.includes("digesty_launch_token")) {
          await client.initEmbedded();
          return;
        }

        const params = new URLSearchParams(window.location.search);
        if (params.has("launch_code")) {
          await client.handleCallback();
          return;
        }

        client.restoreSession();
      } catch {
        // errors surface through state.error
      } finally {
        setIsBootstrapping(false);
        setReady(true);
      }
    })().finally(() => {
      inflightRef.current = null;
    });

    inflightRef.current = promise;
    return promise;
  }, [client]);

  useEffect(() => {
    if (bootstrapModeRef.current === "auto") {
      void runBootstrap();
    }
    return () => {
      client.destroy();
      clientRef.current = null;
    };
  }, [client, runBootstrap]);

  const value = useMemo<MiniAppContextValue>(
    () => ({ client, ready, isBootstrapping, retryBootstrap: runBootstrap }),
    [client, ready, isBootstrapping, runBootstrap],
  );

  return <MiniAppContext.Provider value={value}>{children}</MiniAppContext.Provider>;
}
