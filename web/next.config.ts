import type { NextConfig } from 'next';
import path from 'node:path';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true, // Writes docs/index.html, which any static host serves at /docs/.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(import.meta.dirname) },
};
export default config;
