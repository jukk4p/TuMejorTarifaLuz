import "server-only";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import tariffsData from "./data.json";
import { Tariff, getTariffId } from "./tariffs";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "tariffs.db");

declare global {
    var __tariffsDb: InstanceType<typeof Database> | undefined;
}

function openDb() {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const instance = new Database(DB_PATH);
    instance.pragma("journal_mode = WAL");
    instance.exec(`
        CREATE TABLE IF NOT EXISTS tariffs (
            id TEXT PRIMARY KEY,
            company TEXT NOT NULL,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            p1_kw_day REAL NOT NULL,
            p2_kw_day REAL NOT NULL,
            e1_kwh REAL NOT NULL,
            e2_kwh REAL NOT NULL,
            e3_kwh REAL NOT NULL,
            surplus_kwh REAL,
            surplus_type TEXT,
            surplus_source_url TEXT,
            p1_kw_day_with_taxes REAL,
            p2_kw_day_with_taxes REAL,
            e1_kwh_with_taxes REAL,
            e2_kwh_with_taxes REAL,
            e3_kwh_with_taxes REAL,
            updatedAt TEXT,
            promoNote TEXT,
            permanence INTEGER NOT NULL DEFAULT 0,
            url TEXT NOT NULL,
            logo_url TEXT
        );
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            action TEXT NOT NULL,
            actor TEXT,
            details TEXT NOT NULL
        );
    `);
    return instance;
}

const db = global.__tariffsDb ?? openDb();
if (process.env.NODE_ENV !== "production") {
    global.__tariffsDb = db;
}

const UPSERT_SQL = `
    INSERT INTO tariffs (
        id, company, name, type, p1_kw_day, p2_kw_day, e1_kwh, e2_kwh, e3_kwh,
        surplus_kwh, surplus_type, surplus_source_url,
        p1_kw_day_with_taxes, p2_kw_day_with_taxes, e1_kwh_with_taxes, e2_kwh_with_taxes, e3_kwh_with_taxes,
        updatedAt, promoNote, permanence, url, logo_url
    ) VALUES (
        @id, @company, @name, @type, @p1_kw_day, @p2_kw_day, @e1_kwh, @e2_kwh, @e3_kwh,
        @surplus_kwh, @surplus_type, @surplus_source_url,
        @p1_kw_day_with_taxes, @p2_kw_day_with_taxes, @e1_kwh_with_taxes, @e2_kwh_with_taxes, @e3_kwh_with_taxes,
        @updatedAt, @promoNote, @permanence, @url, @logo_url
    )
    ON CONFLICT(id) DO UPDATE SET
        company = excluded.company,
        name = excluded.name,
        type = excluded.type,
        p1_kw_day = excluded.p1_kw_day,
        p2_kw_day = excluded.p2_kw_day,
        e1_kwh = excluded.e1_kwh,
        e2_kwh = excluded.e2_kwh,
        e3_kwh = excluded.e3_kwh,
        surplus_kwh = excluded.surplus_kwh,
        surplus_type = excluded.surplus_type,
        surplus_source_url = excluded.surplus_source_url,
        p1_kw_day_with_taxes = excluded.p1_kw_day_with_taxes,
        p2_kw_day_with_taxes = excluded.p2_kw_day_with_taxes,
        e1_kwh_with_taxes = excluded.e1_kwh_with_taxes,
        e2_kwh_with_taxes = excluded.e2_kwh_with_taxes,
        e3_kwh_with_taxes = excluded.e3_kwh_with_taxes,
        updatedAt = excluded.updatedAt,
        promoNote = excluded.promoNote,
        permanence = excluded.permanence,
        url = excluded.url,
        logo_url = excluded.logo_url
`;

function toRow(tariff: Tariff) {
    return {
        id: getTariffId(tariff),
        company: tariff.company,
        name: tariff.name,
        type: tariff.type,
        p1_kw_day: tariff.p1_kw_day,
        p2_kw_day: tariff.p2_kw_day,
        e1_kwh: tariff.e1_kwh,
        e2_kwh: tariff.e2_kwh,
        e3_kwh: tariff.e3_kwh,
        surplus_kwh: tariff.surplus_kwh ?? null,
        surplus_type: tariff.surplus_type ?? null,
        surplus_source_url: tariff.surplus_source_url ?? null,
        p1_kw_day_with_taxes: tariff.p1_kw_day_with_taxes ?? null,
        p2_kw_day_with_taxes: tariff.p2_kw_day_with_taxes ?? null,
        e1_kwh_with_taxes: tariff.e1_kwh_with_taxes ?? null,
        e2_kwh_with_taxes: tariff.e2_kwh_with_taxes ?? null,
        e3_kwh_with_taxes: tariff.e3_kwh_with_taxes ?? null,
        updatedAt: tariff.updatedAt ?? null,
        promoNote: tariff.promoNote ?? null,
        permanence: tariff.permanence ? 1 : 0,
        url: tariff.url,
        logo_url: tariff.logo_url ?? null,
    };
}

interface TariffRow {
    id: string;
    company: string;
    name: string;
    type: Tariff["type"];
    p1_kw_day: number;
    p2_kw_day: number;
    e1_kwh: number;
    e2_kwh: number;
    e3_kwh: number;
    surplus_kwh: number | null;
    surplus_type: Tariff["surplus_type"] | null;
    surplus_source_url: string | null;
    p1_kw_day_with_taxes: number | null;
    p2_kw_day_with_taxes: number | null;
    e1_kwh_with_taxes: number | null;
    e2_kwh_with_taxes: number | null;
    e3_kwh_with_taxes: number | null;
    updatedAt: string | null;
    promoNote: string | null;
    permanence: number;
    url: string;
    logo_url: string | null;
}

function fromRow(row: TariffRow): Tariff {
    return {
        id: row.id,
        company: row.company,
        name: row.name,
        type: row.type,
        p1_kw_day: row.p1_kw_day,
        p2_kw_day: row.p2_kw_day,
        e1_kwh: row.e1_kwh,
        e2_kwh: row.e2_kwh,
        e3_kwh: row.e3_kwh,
        surplus_kwh: row.surplus_kwh ?? undefined,
        surplus_type: row.surplus_type ?? undefined,
        surplus_source_url: row.surplus_source_url ?? undefined,
        p1_kw_day_with_taxes: row.p1_kw_day_with_taxes ?? undefined,
        p2_kw_day_with_taxes: row.p2_kw_day_with_taxes ?? undefined,
        e1_kwh_with_taxes: row.e1_kwh_with_taxes ?? undefined,
        e2_kwh_with_taxes: row.e2_kwh_with_taxes ?? undefined,
        e3_kwh_with_taxes: row.e3_kwh_with_taxes ?? undefined,
        updatedAt: row.updatedAt ?? undefined,
        promoNote: row.promoNote ?? undefined,
        permanence: !!row.permanence,
        url: row.url,
        logo_url: row.logo_url ?? undefined,
    };
}

// First boot: seed from the existing static data.json so the switch to
// SQLite doesn't start from an empty catalog.
const existingCount = (db.prepare("SELECT COUNT(*) as c FROM tariffs").get() as { c: number }).c;
if (existingCount === 0) {
    const insert = db.prepare(UPSERT_SQL);
    const seedAll = db.transaction((tariffs: Tariff[]) => {
        for (const t of tariffs) insert.run(toRow(t));
    });
    seedAll(tariffsData as Tariff[]);
}

export function getAllTariffs(): Tariff[] {
    const rows = db.prepare("SELECT * FROM tariffs ORDER BY company, name").all() as TariffRow[];
    return rows.map(fromRow);
}

export function getTariffByIdFromDb(id: string): Tariff | undefined {
    const row = db.prepare("SELECT * FROM tariffs WHERE id = ?").get(id) as TariffRow | undefined;
    return row ? fromRow(row) : undefined;
}

export function upsertTariffInDb(tariff: Tariff): Tariff {
    const row = toRow(tariff);
    db.prepare(UPSERT_SQL).run(row);
    return fromRow(row);
}

export function deleteTariffFromDb(id: string): void {
    db.prepare("DELETE FROM tariffs WHERE id = ?").run(id);
}

export type LogAction = "tariff_create" | "tariff_update" | "tariff_delete";

export interface LogEntry {
    id: number;
    timestamp: string;
    action: LogAction;
    actor: string | null;
    details: string;
}

export function addLog(action: LogAction, actor: string | undefined, details: string): void {
    db.prepare("INSERT INTO logs (timestamp, action, actor, details) VALUES (?, ?, ?, ?)")
        .run(new Date().toISOString(), action, actor ?? null, details);
}

export function getRecentLogs(limit = 50): LogEntry[] {
    return db.prepare("SELECT * FROM logs ORDER BY id DESC LIMIT ?").all(limit) as LogEntry[];
}
