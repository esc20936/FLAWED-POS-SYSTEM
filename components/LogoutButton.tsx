"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  async function handleClick() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-sm text-zinc-600 hover:text-zinc-900 px-2 py-1 rounded-md hover:bg-zinc-100 transition-colors"
    >
      Sign out
    </button>
  );
}
