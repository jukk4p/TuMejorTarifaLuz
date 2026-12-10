import { NextResponse } from "next/server";
import { deleteTariffFromDb, getTariffByIdFromDb, addLog } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const admin = await requireAdmin(request);
    if (!admin) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const existing = getTariffByIdFromDb(id);
    deleteTariffFromDb(id);
    addLog(
        "tariff_delete",
        admin.email || admin.uid,
        existing ? `${existing.company} — ${existing.name}` : id
    );
    return NextResponse.json({ success: true });
}
