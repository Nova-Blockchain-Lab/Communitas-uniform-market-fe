import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Inter, JetBrains_Mono } from "next/font/google";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createAppKit } from "@reown/appkit/react";
import type { AppKitNetwork } from "@reown/appkit/networks";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "react-hot-toast";

import { wagmiAdapter, wagmiConfig, projectId, metadata, networks } from "@/config/wagmi";
import { defaultChain } from "@/config/chains";
import { AppProvider } from "@/context/AppContext";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

// Self-hosted by next/font, so no request to Google at runtime
const inter = Inter({ subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"] });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

if (projectId) {
  createAppKit({
    adapters: [wagmiAdapter],
    projectId,
    networks,
    defaultNetwork: defaultChain as AppKitNetwork,
    metadata,
    features: {
      analytics: true,
      email: true,
      socials: ["google", "x", "github", "discord", "apple", "facebook"],
      emailShowWallets: true,
    },
  });
}

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover"
        />
        <title>COMMUNITAS v1 archive (Nova Cidade L3)</title>
      </Head>
      {/* Legacy archive banner. Height comes from --banner-height in globals.css. */}
      <div
        role="note"
        className="fixed inset-x-0 top-0 z-50 flex items-center justify-center overflow-hidden px-3 text-center text-xs leading-4 bg-amber-950 text-amber-100 border-b border-amber-700/50"
        style={{ height: "var(--banner-height)" }}
      >
        <p>
          Archive: COMMUNITAS v1 on the Nova Cidade L3.
          <span className="hidden lg:inline"> This page shows the history of the first deployment.</span>{" "}
          The live markets are at{" "}
          <a href="https://wattswap.vercel.app" className="font-semibold underline">
            wattswap.vercel.app
          </a>
        </p>
      </div>
      <style jsx global>{`
        :root {
          --font-base: ${inter.style.fontFamily}, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          --font-mono: ${jetbrainsMono.style.fontFamily}, "Fira Code", monospace;
        }
      `}</style>

      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <Analytics />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: "var(--color-bg-elevated)",
                  color: "var(--color-text-primary)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-lg)",
                },
              }}
            />
            <ErrorBoundary>
              <Component {...pageProps} />
            </ErrorBoundary>
          </AppProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </>
  );
}
