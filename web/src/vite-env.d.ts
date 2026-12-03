/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_E2E?: string;
}

interface Window {
  /** Set after the e2e boot has evaluated the catalog and orders remotes. */
  marlowRemotesReady?: boolean;
}
