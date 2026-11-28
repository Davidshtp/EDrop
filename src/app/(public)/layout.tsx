export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div data-landing-page>{children}</div>;
}
