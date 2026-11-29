import "./globals.css";
import { GeistSans } from "geist/font/sans";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
export const metadata = {
  title: "Drive Film Index",
  description: "Personal film & series library across Google Drive accounts",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Film Index",
  },
  icons: {
    icon: "/icons/icon-512.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: "#101113",
  viewportFit: "cover",
  initialScale: 1,
  width: "device-width",

};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={GeistSans.variable + " h-full antialiased"} suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-bg text-text">
        <script dangerouslySetInnerHTML={{__html: `try { var m=localStorage.getItem("dfi-theme")||"system"; document.documentElement.dataset.theme=m==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):m; } catch(e) {}`}} />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
