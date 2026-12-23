import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export default async function HomePage() {
  const adminCount = await prisma.user.count({
    where: { role: "ADMIN", isActive: true },
  });

  if (adminCount === 0) {
    redirect("/setup");
  }

  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role === "ADMIN") {
    redirect("/admin/dashboard");
  } else {
    redirect("/salesperson/dashboard");
  }
}
