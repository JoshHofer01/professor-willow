import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SidebarInset, SidebarProvider } from "@/components/shadcn/sidebar";
import { AppSidebar } from "@/components/Sidebar";
import TopNav from "@/components/TopNav";
import PageFooter from "@/components/PageFooter";
import { DashboardEditProvider } from "@/components/Dashboard/DashboardEditProvider";
import { GoogleAnalytics } from "@next/third-parties/google";
import type { Viewport, Metadata } from "next";
import { LAYOUT_STORAGE_KEY } from "@/utils/dashboardLayout";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://professorwillow.me"),
  openGraph: {
    title: 'ProfessorWillow | Pokemon GO Companion',
    siteName: 'ProfessorWillow',
    locale: 'en_US',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
    googleBot: "index, follow",
  },
  applicationName: "ProfessorWillow",
  appleWebApp: {
    title: "ProfessorWillow",
    statusBarStyle: "default",
    capable: true,
  },
  icons: {
    icon: [
      {
        url: "/favicon.ico",
        type: "image/x-icon",
      },
      {
        url: "/branding/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png"
      },
      {
        url: "/branding/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png"
      }
    ],
    shortcut: [
      {
        url: "/favicon.ico",
        type: "image/x-icon",
      },
    ],
    apple: [
      {
        url: "/branding/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png"
      }
    ],
    other: [
      {
        rel: 'android-chrome-192x192',
        url: '/branding/android-chrome-192x192.png',
      },
      {
        rel: 'android-chrome-512x512',
        url: '/branding/android-chrome-512x512.png',
      }
    ]
  },
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: the script below may mark <html> before React hydrates.
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/*
          Runs before the page paints, so a saved dashboard layout shows
          skeletons instead of the default order (see globals.css and
          DashboardGrid). In the layout, not the page, because layouts aren't
          re-rendered on client-side navigation, where React won't run scripts.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem(${JSON.stringify(LAYOUT_STORAGE_KEY)}))document.documentElement.setAttribute("data-dashboard-pending","")}catch(e){}`,
          }}
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla's
          cz-shortcut-listen) add attributes to <body> before React loads. */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <GoogleAnalytics gaId="G-9FZ3MR1FFD" />
        {/* Shares dashboard edit mode between the sidebar and the dashboard page. */}
        <DashboardEditProvider>
          <TopNav />
          <SidebarProvider>
            <AppSidebar />
            {/* SidebarInset is the page's <main> landmark. */}
            <SidebarInset className="overflow-x-hidden">
              <div>
                {children}
                <PageFooter />
              </div>
            </SidebarInset>
          </SidebarProvider>
        </DashboardEditProvider>
      </body>
    </html>
  );
}
