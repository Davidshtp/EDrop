import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tu música va contigo",
  description: "Encuentra tu próximo parlante portátil. Conoce sus detalles y pide con pago contraentrega en Colombia.",
  alternates: { canonical: "/jbl-xtreme-4/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
