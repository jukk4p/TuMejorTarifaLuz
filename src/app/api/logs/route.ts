import { NextResponse } from "next/server";
import { getRecentLogs } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET(request: Request) {
    const admin = await requireAdmin(request);
    if (!admin) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    return NextResponse.json({ logs: getRecentLogs() });
}
