import { redirect } from "next/navigation";

// /admin has no page of its own: open the dashboard (which sends to login when signed out)
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
