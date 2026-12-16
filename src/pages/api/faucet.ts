import type { NextApiRequest, NextApiResponse } from "next";

// Legacy L3 archive: the Nova Cidade L3 faucet no longer exists.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.status(410).json({
    error: "The Nova Cidade L3 faucet is closed. The live markets are at https://wattswap.vercel.app",
  });
}
