import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unloop · Subscription workspace",
  description:
    "Keep track of subscriptions, check cancellation policies, and keep your evidence together.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
