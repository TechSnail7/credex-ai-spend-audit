import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "StackTrim - AI Spend Audit",
  description:
    "Audit AI tool spend, find plan waste, and share a public savings report without a login.",
  openGraph: {
    title: "StackTrim - AI Spend Audit",
    description: "Find wasted AI tool spend before renewal.",
    images: ["/og-image.svg"]
  },
  twitter: {
    card: "summary_large_image",
    title: "StackTrim - AI Spend Audit",
    description: "Find wasted AI tool spend before renewal.",
    images: ["/og-image.svg"]
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
