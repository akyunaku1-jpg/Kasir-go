import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import ClientOnly from "@/components/ClientOnly";
import ToastContainer from "@/components/Toast";
import ThemeProvider from "@/components/ThemeProvider";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Kasir Go - Simple POS for Cafe",
  description:
    "Simple application without hassle. Fast service, transaction processing and reports in one system.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#34786C",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={nunito.variable} suppressHydrationWarning>
      <body className="font-nunito">
        <div className="page-container">
          <ClientOnly>
            <ThemeProvider>
              <ToastContainer />
              {children}
            </ThemeProvider>
          </ClientOnly>
        </div>
      </body>
    </html>
  );
}
