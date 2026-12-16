import type { NextApiRequest, NextApiResponse } from "next";
import {
  createPublicClient,
  createWalletClient,
  http,
  parseEther,
  formatEther,
  isAddress,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { novaCidadeMainnet as novaCidade, SEPOLIA_PRIORITY_FEE, SEPOLIA_PUBLIC_RPC } from "@/config/chains";

/* ── Ethereum Sepolia (parent chain, server-side) ──
 * Server-only var: a server request carries no Origin header, so the browser's
 * domain-restricted key would be rejected here. Unset: the public RPC. */
const sepoliaRpc = process.env.SEPOLIA_RPC_URL || SEPOLIA_PUBLIC_RPC;

const SEPOLIA_EXPLORER = "https://sepolia.etherscan.io";
const NOVA_EXPLORER = novaCidade.blockExplorers.default.url.replace(/\/$/, "");

/* ── Amounts ── */
// Nova Cidade L2: covers every market test (bids, asks, claims, clearing).
const FAUCET_AMOUNT_NOVA = "0.001";
// Ethereum Sepolia: covers the two bridge-dependent tests (deposit + withdrawal
// claim). 0.001 ETH bridges across and ~0.0005 ETH covers gas on both legs.
const FAUCET_AMOUNT_SEPOLIA = "0.0015";

// Stop if the faucet wallet runs too low on either chain.
const MIN_BALANCE_NOVA = parseEther("0.002");
const MIN_BALANCE_SEPOLIA = parseEther("0.003");

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { address, password } = req.body as {
    address?: string;
    password?: string;
  };

  /* ── Validate env ── */
  const faucetPassword = process.env.FAUCET_PASSWORD;
  const faucetPrivateKey = process.env.FAUCET_PRIVATE_KEY;

  if (!faucetPassword || !faucetPrivateKey) {
    return res.status(500).json({ error: "Faucet not configured" });
  }

  /* ── Validate inputs ── */
  if (!password || password !== faucetPassword) {
    return res.status(403).json({ error: "Invalid password" });
  }

  if (!address || !isAddress(address)) {
    return res.status(400).json({ error: "Invalid wallet address" });
  }

  const to = address as `0x${string}`;

  try {
    const account = privateKeyToAccount(
      faucetPrivateKey.startsWith("0x")
        ? (faucetPrivateKey as `0x${string}`)
        : (`0x${faucetPrivateKey}` as `0x${string}`),
    );

    const novaTransport = http();
    const sepoliaTransport = http(sepoliaRpc);

    const novaPublic = createPublicClient({
      chain: novaCidade,
      transport: novaTransport,
    });
    const sepoliaPublic = createPublicClient({
      chain: sepolia,
      transport: sepoliaTransport,
    });

    /* ── Balance checks on both chains ── */
    const [novaBalance, sepoliaBalance] = await Promise.all([
      novaPublic.getBalance({ address: account.address }),
      sepoliaPublic.getBalance({ address: account.address }),
    ]);

    if (novaBalance < MIN_BALANCE_NOVA) {
      return res.status(503).json({
        error: `Faucet is low on Nova Cidade L2 (${formatEther(novaBalance)} ETH). Please contact the team.`,
      });
    }
    if (sepoliaBalance < MIN_BALANCE_SEPOLIA) {
      return res.status(503).json({
        error: `Faucet is low on Ethereum Sepolia (${formatEther(sepoliaBalance)} ETH). Please contact the team.`,
      });
    }

    const novaWallet = createWalletClient({
      account,
      chain: novaCidade,
      transport: novaTransport,
    });
    const sepoliaWallet = createWalletClient({
      account,
      chain: sepolia,
      transport: sepoliaTransport,
    });

    /* ── Send on Nova Cidade L2 ── */
    const novaHash = await novaWallet.sendTransaction({
      to,
      value: parseEther(FAUCET_AMOUNT_NOVA),
    });

    /* ── Send on Ethereum Sepolia ──
     * 5x base-fee buffer as in the bridge buttons, plus a non-zero tip: L1
     * builders order by tip and may leave a zero-tip transaction out. */
    const sepoliaBlock = await sepoliaPublic.getBlock({ blockTag: "latest" });
    const sepoliaBaseFee = sepoliaBlock.baseFeePerGas ?? 0n;
    const sepoliaHash = await sepoliaWallet.sendTransaction({
      to,
      value: parseEther(FAUCET_AMOUNT_SEPOLIA),
      maxPriorityFeePerGas: SEPOLIA_PRIORITY_FEE,
      maxFeePerGas: sepoliaBaseFee * 5n + SEPOLIA_PRIORITY_FEE,
    });

    return res.status(200).json({
      // Legacy fields (Nova Cidade) kept for backwards compatibility.
      hash: novaHash,
      amount: FAUCET_AMOUNT_NOVA,
      explorer: `${NOVA_EXPLORER}/tx/${novaHash}`,
      // Per-chain breakdown.
      novaCidade: {
        chain: "Nova Cidade L2",
        amount: FAUCET_AMOUNT_NOVA,
        hash: novaHash,
        explorer: `${NOVA_EXPLORER}/tx/${novaHash}`,
      },
      sepolia: {
        chain: "Ethereum Sepolia",
        amount: FAUCET_AMOUNT_SEPOLIA,
        hash: sepoliaHash,
        explorer: `${SEPOLIA_EXPLORER}/tx/${sepoliaHash}`,
      },
    });
  } catch (err: any) {
    const message =
      err?.shortMessage || err?.message || "Transaction failed";
    return res.status(500).json({ error: message });
  }
}
