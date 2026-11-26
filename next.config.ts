/** @type {import('next').NextConfig} */
import type { NextConfig } from 'next'

// Restrictive directives that do not limit scripts or styles: HeroUI and
// framer-motion inject inline styles, so script-src/style-src need a
// separate check before they are added.
const contentSecurityPolicy = [
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers () {
    return [
      {
        source: '/(.*)',
        headers: [
          // Permitimos popups (requerido por GSI popup)
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },

          // Security headers
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The legacy XSS auditor is deprecated and can itself leak data;
          // "0" disables it, as current guidance recommends.
          { key: 'X-XSS-Protection', value: '0' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains'
          },
        ],
      },
    ]
  },
};

export default nextConfig
