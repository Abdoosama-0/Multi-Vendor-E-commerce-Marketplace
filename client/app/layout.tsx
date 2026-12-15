// Root layout for every page (navbar, footer and font)
import type { Metadata } from "next";

import "./globals.css";
import Nav from "@/components/nav";



export const metadata: Metadata = {
  title: "FastStore",
  description: "Multi-vendor marketplace: browse independent stores",
  other: {
    "google-adsense-account": "ca-pub-4436694169822850"
  }
};

// Wraps each page with the shared parts
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {



  return (
    <html lang="en">
      <body
        className={` antialiased `}
      >
        <Nav />

        {children}




      </body>
    </html>
  );
}
