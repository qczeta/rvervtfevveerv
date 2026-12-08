import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: "rvervtfevveerv",
  description: "A new prototype",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-brand="zeta">
      <body>{children}</body>
    </html>
  )
}
