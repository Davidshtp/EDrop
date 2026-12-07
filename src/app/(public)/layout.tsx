import { MetaPixel } from "@/components/landing/meta-pixel";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-landing-page>
      <MetaPixel />
      {children}
    </div>
  );
}
