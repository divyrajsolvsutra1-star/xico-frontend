import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { XicoProvider } from "@/context/XicoContext";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
    title: "XIKO · Business Manager",
    description:
      "XIKO — Business Operations for Orders, Inventory, Cash Register & Reports.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
      <html lang="en" className={`${inter.variable} h-full antialiased`}>
        <body className="min-h-full bg-[#f4f5f7] text-[#1f161a] font-sans">
          <XicoProvider>
            <AppShell>{children}</AppShell>
          </XicoProvider>
        </body>
      </html>
    );
  }
