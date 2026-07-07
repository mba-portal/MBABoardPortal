import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwRegister } from "@/components/sw-register";

export const metadata: Metadata = {
  title: "MBA Board Portal",
  description:
    "Board management portal for the MacArthur Business Alliance — the unifying voice for businesses and the greater MacArthur Hub.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MBA Board",
  },
};

export const viewport: Viewport = {
  themeColor: "#11233d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800;900&family=Figtree:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased min-h-dvh">
        <div className="bg-navy-900 text-navy-200 text-[11px] tracking-wide text-center py-1 px-2 select-none">
          <span className="font-display font-bold text-gold-300 tracking-[0.14em]">MACARTHUR BUSINESS ALLIANCE</span>
          &ensp;|&ensp;Board Portal · Confidential
        </div>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
