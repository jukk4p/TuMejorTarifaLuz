import { NextResponse } from "next/server";
import { getAllTariffs, upsertTariffInDb, addLog } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import type { Tariff } from "@/lib/tariffs";

export async function GET() {
    const tariffs = getAllTariffs();
    return NextResponse.json({ tariffs });
}

export async function POST(request: Request) {
    const admin = await requireAdmin(request);
    if (!admin) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const required = ["company", "name", "type", "url"] as const;
    for (const field of required) {
        if (!body[field]) {
            return NextResponse.json({ error: `Falta el campo "${field}"` }, { status: 400 });
        }
    }

    const tariff: Tariff = {
        ...body,
        p1_kw_day: Number(body.p1_kw_day || 0),
        p2_kw_day: Number(body.p2_kw_day || 0),
        e1_kwh: Number(body.e1_kwh || 0),
        e2_kwh: Number(body.e2_kwh || 0),
        e3_kwh: Number(body.e3_kwh || 0),
        permanence: Boolean(body.permanence),
    };

    const isUpdate = Boolean(body.id);
    const saved = upsertTariffInDb(tariff);
    addLog(
        isUpdate ? "tariff_update" : "tariff_create",
        admin.email || admin.uid,
        `${saved.company} — ${saved.name}`
    );
    return NextResponse.json({ tariff: saved });
}
