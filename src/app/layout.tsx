import type { Metadata } from "next";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/700.css";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import Footer from "@/components/Footer";
import { getSiteConfig } from "@/lib/site-config";

export function generateMetadata(): Metadata {
  const config = getSiteConfig();
  return {
    metadataBase: new URL(config.appUrl),
    title: {
      default: config.siteName,
      template: `%s | ${config.siteName}`,
    },
    description: config.description,
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: config.siteName,
      title: config.siteName,
      description: config.description,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, siteConfig] = await Promise.all([
    auth.api.getSession({
      headers: await headers(),
    }),
    Promise.resolve(getSiteConfig()),
  ]);

  return (
    <html lang="fa" dir="rtl">
      <body className="font-sans pt-0 antialiased">
        <Navbar
          user={session?.user ?? null}
          brandEn={siteConfig.siteBrandEn}
        />
        {children}
        <Footer config={siteConfig} />
      </body>
    </html>
  );
}
