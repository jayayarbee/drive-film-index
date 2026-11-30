import "./globals.css";
import { GeistSans } from "geist/font/sans";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
export const metadata = {
  title: "Drive Media Index",
  applicationName: "Drive Media Index",
  description: "Personal media management",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DMI",
  },
  icons: {
    icon: { url: "/icons/dmi-icon-adaptive.svg", type: "image/svg+xml" },
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: "#141416",
  viewportFit: "cover",
  initialScale: 1,
  width: "device-width",

};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={GeistSans.variable + " h-full antialiased"} suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-bg text-text">
        <script dangerouslySetInnerHTML={{__html: `try { if (localStorage.getItem("dfi-theme") === "light") { document.documentElement.dataset.theme = "light"; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#f8f9fa"); } } catch {}`}} />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
