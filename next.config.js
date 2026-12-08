/** @type {import('next').NextConfig} */
const nextConfig = {
  typedRoutes: true,
  devIndicators: false
}
module.exports = phase => ({
  ...nextConfig,
  // Keep the ODS+ preview separate from manually started Next.js dev servers.
  distDir: phase === 'phase-development-server'
    ? (process.env.ODS_MANAGED_NEXT_DEV === '1' ? '.next-ods-dev' : '.next-dev')
    : '.next',
})
