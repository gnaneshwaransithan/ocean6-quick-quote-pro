import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ocean6 Holidays – Quick Quote Pro",
  description:
    "Internal quotation, costing, pricing configuration, and client management system for Ocean6 Holidays.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f4f7fb] text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
