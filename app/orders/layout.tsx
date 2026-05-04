import Link from "next/link";
import { getSession } from "@/lib/session";
import { LogoutButton } from "@/components/LogoutButton";

export default async function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const user = session.user;

  const initial = (user?.display_name || user?.email || "?")
    .charAt(0)
    .toUpperCase();

  const ordersHref = user ? `/orders/${user.id}` : "/orders";

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-6">
          <Link
            href={ordersHref}
            className="font-semibold tracking-tight flex items-center gap-2"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white text-xs font-semibold">
              FP
            </span>
            <span>Flawed POS</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link
              href={ordersHref}
              className="px-3 py-1.5 rounded-md text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            >
              Orders
            </Link>
            <Link
              href="/orders/new"
              className="px-3 py-1.5 rounded-md text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            >
              New order
            </Link>
            <Link
              href="/orders/search"
              className="px-3 py-1.5 rounded-md text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            >
              Search
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 text-xs font-medium">
                {initial}
              </span>
              <span className="text-zinc-600 hidden sm:inline">
                {user?.display_name || user?.email}
              </span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
