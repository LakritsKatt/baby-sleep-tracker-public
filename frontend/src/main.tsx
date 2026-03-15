// src/main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { AuthProvider } from "./state/auth"; // ✅ ADDED
import { CurrentChildProvider } from "./state/currentChild";
import { SyncProvider } from "./state/sync"; // ✅ ADDED

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error('No element with id="root" found in index.html');

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider> {/* ✅ ADDED - wraps entire app */}
        <SyncProvider>
          <CurrentChildProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </CurrentChildProvider>
        </SyncProvider>
      </AuthProvider> {/* ✅ ADDED */}

      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  </StrictMode>
);
