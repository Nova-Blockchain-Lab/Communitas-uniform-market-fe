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
import { novaCidadeMainnet as novaCidade, SEPOLIA_PRIORITY_FEE, SEPOLIA_PUBLIC_RPC } from "../../src/config/chains";

/* ── Ethereum Sepolia (parent chain, server-side) ──
 * Server-only var: a server request carries no Origin header, so the browser's
 * domain-restricted key would be rejected here. Unset: the public RPC. */
const sepoliaRpcUrl = (env: Env) => env.SEPOLIA_RPC_URL || SEPOLIA_PUBLIC_RPC;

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

type Env = { FAUCET_PASSWORD?: string; FAUCET_PRIVATE_KEY?: string; SEPOLIA_RPC_URL?: string };

const reply = (status: number, body: object) => Response.json(body, { status });

// Cloudflare Pages Function. POST only: any other method gets the 404 page.
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const { address, password } = ((await request.json().catch(() => null)) ?? {}) as {
    address?: string;
    password?: string;
  };

  /* ── Validate env ── */
  const faucetPassword = env.FAUCET_PASSWORD;
  const faucetPrivateKey = env.FAUCET_PRIVATE_KEY;

  if (!faucetPassword || !faucetPrivateKey) {
    return reply(500, { error: "Faucet not configured" });
  }

  /* ── Validate inputs ── */
  if (!password || password !== faucetPassword) {
    return reply(403, { error: "Invalid password" });
  }

  if (!address || !isAddress(address)) {
    return reply(400, { error: "Invalid wallet address" });
  }

  const to = address as `0x${string}`;

  try {
    const account = privateKeyToAccount(
      faucetPrivateKey.startsWith("0x")
        ? (faucetPrivateKey as `0x${string}`)
        : (`0x${faucetPrivateKey}` as `0x${string}`),
    );

    const novaTransport = http();
    const sepoliaTransport = http(sepoliaRpcUrl(env));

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
      return reply(503, {
        error: `Faucet is low on Nova Cidade L2 (${formatEther(novaBalance)} ETH). Please contact the team.`,
      });
    }
    if (sepoliaBalance < MIN_BALANCE_SEPOLIA) {
      return reply(503, {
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

    return reply(200, {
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
    return reply(500, { error: message });
  }
}
