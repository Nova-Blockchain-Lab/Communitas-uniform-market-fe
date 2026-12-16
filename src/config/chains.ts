/**
 * Chain configuration for the application
 */

import { sepolia } from "wagmi/chains";
import { defineChain, parseGwei } from "viem";
import outputInfo from "@/../constants/outputInfo.json";

// Nova Cidade L2 chain definition
export const novaCidadeMainnet = defineChain({
  id: outputInfo.chainInfo.chainId,
  name: outputInfo.chainInfo.chainName,
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: [outputInfo.chainInfo.rpcUrl] },
  },
  blockExplorers: {
    default: { name: "Blockscout", url: outputInfo.chainInfo.explorerUrl },
  },
});

// Default chain is Nova Cidade L2
export const defaultChain = novaCidadeMainnet;

// Public Ethereum Sepolia RPC with CORS open. It serves eth_getLogs over at most 50,000
// blocks and only about the last 10,000 blocks of history, so it is a backup behind a
// keyed endpoint, never the primary.
export const SEPOLIA_PUBLIC_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

// Keyed Sepolia endpoint for browser reads. NEXT_PUBLIC_ means it ships in the client
// bundle, so it must hold a key restricted by domain allowlist. Unset: public RPC.
const keyedRpc = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
export const SEPOLIA_RPC = keyedRpc || SEPOLIA_PUBLIC_RPC;
export const sepoliaRpcUrls = keyedRpc ? [keyedRpc, SEPOLIA_PUBLIC_RPC] : [SEPOLIA_PUBLIC_RPC];

// Stock chain on purpose: AppKit and wagmi hand `rpcUrls.default` to the wallet in
// wallet_addEthereumChain, and a domain-restricted key fails from a wallet. The keyed URL
// is used only through the wagmi transport and the providers in providers.ts.
export const baseChain = sepolia;

// Tip for transactions on Ethereum Sepolia. Unlike the Arbitrum sequencer, L1 block
// builders order by tip and may skip a zero-tip transaction. At Sepolia's base fee
// (about 0.001 gwei in Dec 2026) 0.1 gwei costs about 0.00001 ETH per 100k gas.
export const SEPOLIA_PRIORITY_FEE = parseGwei("0.1");
