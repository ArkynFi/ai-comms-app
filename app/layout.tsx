import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Friction Detection App',
  description: 'AI-powered team workflow friction detection',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
