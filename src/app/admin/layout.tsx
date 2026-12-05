import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import AdminSidebar from "./AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/");
  }

  return (
    <div
      dir="rtl"
      className="flex min-h-screen bg-background text-foreground antialiased selection:bg-accent selection:text-primary relative"
    >
      {/* ───── PERSISTENT RIGHT-SIDE SIDEBAR ───── */}
      <AdminSidebar />

      {/* ───── MAIN CONTENT AREA (Flows left) ───── */}
      <main className="flex-1 p-4 sm:p-6 md:p-10 pr-20 md:pr-24 lg:pr-0 flex flex-col justify-start overflow-y-auto w-full">
        {children}
      </main>
    </div>
  );
}
