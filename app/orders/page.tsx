import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export default async function OrdersIndex() {
  const session = await getSession();
  redirect(`/orders/${session.user!.id}`);
}
