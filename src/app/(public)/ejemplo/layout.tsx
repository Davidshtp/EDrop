import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ejemplo · EDrop",
  description:
    "Landing de ejemplo con pago contraentrega, envío nacional y garantía de 30 días.",
  alternates: { canonical: "/ejemplo/" },
};

export default function EjemploLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}