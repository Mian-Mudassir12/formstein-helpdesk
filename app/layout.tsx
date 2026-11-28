import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Formstein Helpdesk",
  description: "One board for school requests, shop orders, and support messages."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
