import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoFlow Monitor",
  description: "Local monitoring of EcoFlow devices via Bluetooth",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
