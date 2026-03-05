import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'ChartKit — Chart & Graph Image API',
  description: 'Generate beautiful chart images via API. Bar, line, pie, and more.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
