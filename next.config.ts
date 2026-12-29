import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	reactStrictMode: true,
	// Static files in out/, served by Cloudflare Pages. The one server route is functions/api/faucet.ts.
	output: "export",
	images: { unoptimized: true },
	turbopack: {},
	webpack: (config) => {
		config.externals.push("pino-pretty", "lokijs", "encoding");
		config.resolve.fallback = {
			...config.resolve.fallback,
			"@react-native-async-storage/async-storage": false,
		};
		return config;
	},
};

export default nextConfig;
