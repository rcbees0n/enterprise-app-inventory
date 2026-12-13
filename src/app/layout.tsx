import type { Metadata } from "next";
import "./globals.css";

// No web fonts: the app must run with no internet access, so it uses the OS font stack.

export const metadata: Metadata = {
  title: { default: process.env.NEXT_PUBLIC_APP_NAME || "Application Inventory", template: `%s · ${process.env.NEXT_PUBLIC_APP_NAME || "Application Inventory"}` },
  description: "Enterprise application inventory: owners, contracts, installation and security.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
