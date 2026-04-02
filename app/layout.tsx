import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Support Center — Help & Ticket System",
  description: "Submit and track support tickets for all our SaaS services. Get help with billing, technical issues, account problems, and more.",
  keywords: "support, help desk, ticketing system, customer service",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
