import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import { SocketProvider } from "@/components/providers/SocketProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SocketProvider>
      <div className="min-h-screen bg-[#F8F8F8]">
        <AppSidebar />
        <div className="ml-64 flex flex-col min-h-screen">
          <TopBar />
          <main className="flex-1 p-6">
            {children}
          </main>
        </div>
      </div>
    </SocketProvider>
  );
}
