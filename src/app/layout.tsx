import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PENNY — Personal Finance",
  description: "A private personal finance dashboard for tracking income, expenses and budgets."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
