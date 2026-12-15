import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'export', trailingSlash: true,
  transpilePackages: ['@ugc/shared'],
};
export default config;
