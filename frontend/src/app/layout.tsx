import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'LearnOps — Interactive DevOps Learning',
  description: 'Learn Linux and DevOps with theory, quizzes, and real hands-on labs.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth" data-scroll-behavior="smooth">
      <body className="flex min-h-full flex-col bg-white text-zinc-800">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}