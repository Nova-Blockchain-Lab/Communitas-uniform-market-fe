import Head from "next/head";

import SubPageLayout from "@/components/common/SubPageLayout";

// Legacy L3 archive: the faucet is closed, this page only says so.
export default function Faucet() {
  return (
    <>
      <Head>
        <title>Faucet closed | COMMUNITAS v1 archive</title>
        <link rel="icon" href="/Logo-NovaCidade.svg" />
      </Head>

      <SubPageLayout glow="from-cyan-950/25">
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-sm text-gray-300">
          <h1 className="text-lg font-semibold text-white mb-2">Faucet closed</h1>
          <p>
            The Nova Cidade L3 faucet no longer exists. The live markets are at{" "}
            <a href="https://wattswap.vercel.app" className="text-cyan-400 underline">
              wattswap.vercel.app
            </a>
            .
          </p>
        </div>
      </SubPageLayout>
    </>
  );
}
