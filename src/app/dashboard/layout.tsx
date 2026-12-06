import Header from "@/components/header/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper">
      <Header />
      <main className="flex flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
