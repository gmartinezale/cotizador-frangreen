export default function ViewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="bg-gray-100 min-h-dvh">{children}</div>;
}
