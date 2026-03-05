import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'ChartKit — Chart & Graph Image API',
    template: '%s | ChartKit',
  },
  description:
    'Generate beautiful chart images via REST API. Bar, line, pie, doughnut, radar, scatter — all in under 300ms.',
  keywords: ['chart api', 'graph image api', 'chart generation', 'quickchart alternative'],
  authors: [{ name: 'ThreeStack' }],
  creator: 'ThreeStack',
  metadataBase: new URL('https://chartkit.threestack.io'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://chartkit.threestack.io',
    title: 'ChartKit — Chart & Graph Image API',
    description: 'Generate beautiful chart images via REST API in under 300ms.',
    siteName: 'ChartKit',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ChartKit — Chart & Graph Image API',
    description: 'Generate beautiful chart images via REST API in under 300ms.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-950 text-white antialiased">{children}</body>
    </html>
  )
}
