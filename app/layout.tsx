import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { getSiteSettings } from "@/lib/data/public";
import { homeDescription, homeTitle } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

// Same typefaces as the wedding platform: Playfair Display (headings) + Inter (text).
const display = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});
const sans = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const title = homeTitle(s);
  const description = homeDescription(s);
  const city = s.city ? ` in ${s.city}` : "";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${s.academyName}` },
    description,
    applicationName: s.academyName,
    authors: [{ name: s.academyName, url: siteUrl() }],
    creator: s.academyName,
    publisher: s.academyName,
    category: "education",
    keywords: [
      `video editing course${city}`,
      `wedding film editing course${city}`,
      `YouTube video editing course${city}`,
      "youtube story editing course",
      "documentary editing course",
      "Final Cut Pro course",
      "Premiere Pro course",
      "DaVinci Resolve course",
      s.academyName,
    ],
    openGraph: {
      type: "website",
      siteName: s.academyName,
      title,
      description,
      url: "/",
      locale: "en_IN",
    },
    twitter: { card: "summary_large_image", title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-video-preview": -1, "max-snippet": -1 },
    },
    ...(s.googleVerification ? { verification: { google: s.googleVerification } } : {}),
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable} h-full`}>
      <body className="min-h-full">
        {children}
        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            classNames: {
              toast: "!bg-raised !border !border-line-strong !text-paper !rounded-xl !font-sans",
              description: "!text-mist",
            },
          }}
        />
      </body>
    </html>
  );
}
