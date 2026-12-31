import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "IssueTracker Pro",
  description: "Track issues on a shared board",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${font.className} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
