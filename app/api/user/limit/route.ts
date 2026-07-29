import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkAndResetUserLimit } from "@/lib/userLimit";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitInfo = await checkAndResetUserLimit(session.user.id);
  if (!limitInfo) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(limitInfo, { status: 200 });
}
