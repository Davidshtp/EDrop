import type { Metadata, Viewport } from "next";
import { ZoomGuard } from "@/components/zoom-guard";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "EDrop · Landings de contraentrega",
    template: "%s · EDrop",
  },
  description:
    "Landings de un solo producto con pago contraentrega, pedidos por WhatsApp y envío nacional en Colombia.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>
        <ZoomGuard />
        {children}
      </body>
    </html>
  );
}
