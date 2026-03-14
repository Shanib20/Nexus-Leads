import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexus Leads | LinkedIn Discovery",
  description: "Scalable lead generation through intelligent outreach.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

import Navbar from '@/components/Navbar';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background-light dark:bg-background-dark text-neutral-900 dark:text-neutral-100 min-h-screen antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
