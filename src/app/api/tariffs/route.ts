import { NextResponse } from "next/server";
import { getAllTariffs, upsertTariffInDb, addLog } from "@/lib/db";
import { requireAdmin } from "@/lib/adminAuth";
import { CONSTANTS } from "@/lib/tariffs";
import type { Tariff } from "@/lib/tariffs";

// El precio "con impuestos" se deriva siempre del precio base aquí, nunca se
// confía en lo que mande el cliente: el editor del panel no tiene campos para
// tocarlo, así que si se guardara tal cual vino (el valor viejo, sin cambios)
// calculateTariffCost() lo seguiría prefiriendo sobre el precio base nuevo
// (ver getEffectivePrice en tariffs.ts) y la edición de precio quedaría
// anulada en silencio en el comparador real.
const withTaxes = (base: number) => Math.round(base * (1 + CONSTANTS.IEE) * (1 + CONSTANTS.IVA) * 1e6) / 1e6;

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

    const p1_kw_day = Number(body.p1_kw_day || 0);
    const p2_kw_day = Number(body.p2_kw_day || 0);
    const e1_kwh = Number(body.e1_kwh || 0);
    const e2_kwh = Number(body.e2_kwh || 0);
    const e3_kwh = Number(body.e3_kwh || 0);

    const tariff: Tariff = {
        ...body,
        p1_kw_day,
        p2_kw_day,
        e1_kwh,
        e2_kwh,
        e3_kwh,
        p1_kw_day_with_taxes: withTaxes(p1_kw_day),
        p2_kw_day_with_taxes: withTaxes(p2_kw_day),
        e1_kwh_with_taxes: withTaxes(e1_kwh),
        e2_kwh_with_taxes: withTaxes(e2_kwh),
        e3_kwh_with_taxes: withTaxes(e3_kwh),
        updatedAt: new Date().toISOString().split("T")[0],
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
