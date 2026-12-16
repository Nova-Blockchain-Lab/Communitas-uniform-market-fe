import jsonAddresses from "@/../constants/addresses.json";

export const DECIMALS = 18;

// Minutes after a withdrawal before it is expected to be claimable on Ethereum Sepolia:
// up to 60 for the batch poster (max-delay 1h, it waits that long on a quiet chain), about
// 15 until the validator posts the BoLD assertion, and about 53 until it confirms it
// (confirmPeriodBlocks 150 = 30 min, plus validator lag). Measured on batch 2, 15 Dec 2026.
export const CONFIRMATION_BUFFER_MINUTES = 130;

// Read-only archive of the market on the old Nova Cidade L3 (v1)
export const LEGACY_URL = "https://communitas-legacy.vercel.app";

/** Per chain id, per contract name, per region: deployed contract address */
export const contractAddresses = jsonAddresses as Record<
  string,
  Record<string, Record<string, `0x${string}`>>
>;

export const OPENSEA_URL_CREATOR = (contract: string, tokenId: string) =>
  `https://testnets.opensea.io/assets/sepolia/${contract}/${tokenId}`;

// The contract works in Watts, the UI shows kWh
export const WATTS_PER_KWH = 1000;
