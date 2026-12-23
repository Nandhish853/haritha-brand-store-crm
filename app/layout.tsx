import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brand Store — Visitor Management & CRM",
  description:
    "Premium Home Appliance Retail Store Visitor Management, Sales CRM and Conversion Tracking System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-surface font-sans antialiased text-on-surface">
        {children}
      </body>
    </html>
  );
}
