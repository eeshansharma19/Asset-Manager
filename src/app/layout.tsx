import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Asset Manager",
  description: "Conversational portfolio intelligence from uploaded holdings screenshots.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
