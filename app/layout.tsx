import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Letter Rush — The Quick-Fire Category Game",
  description: "Think fast, lock a letter, and beat the clock in this pass-and-play category game.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
