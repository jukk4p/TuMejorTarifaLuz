"use client";

import { useEffect, useState } from "react";
import { Inbox } from "lucide-react";
import { auth } from "@/lib/firebase";

interface LogEntry {
    id: number;
    timestamp: string;
    action: "tariff_create" | "tariff_update" | "tariff_delete";
    actor: string | null;
    details: string;
}

const ACTION_LABELS: Record<LogEntry["action"], string> = {
    tariff_create: "Tarifa creada",
    tariff_update: "Tarifa actualizada",
    tariff_delete: "Tarifa eliminada",
};

export default function LogsPage() {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const idToken = await auth.currentUser?.getIdToken();
                if (!idToken) return;
                const res = await fetch("/api/logs", {
                    headers: { Authorization: `Bearer ${idToken}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    setLogs(data.logs || []);
                }
            } catch (error) {
                console.error("Error al cargar logs:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    return (
        <div className="space-y-8">
            <div className="space-y-1">
                <h1 className="text-2xl font-800 dark:text-white uppercase tracking-tight">Logs del Sistema</h1>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest">Actividad real de creación, edición y borrado de tarifas</p>
            </div>

            <div className="premium-card p-4 sm:p-8">
                {loading ? (
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 text-center py-10">Cargando...</p>
                ) : logs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                        <Inbox className="w-10 h-10 text-slate-300" />
                        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Todavía no hay actividad registrada</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {logs.map((log) => (
                            <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface-2 rounded-xl border border-border gap-4">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                                    <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
                                        {new Date(log.timestamp).toLocaleString("es-ES")}
                                    </span>
                                    <div className="space-y-0.5">
                                        <p className="text-xs font-bold dark:text-white">{log.details}</p>
                                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase">Admin: {log.actor || "Desconocido"}</p>
                                    </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase w-fit ${log.action === 'tariff_delete' ? 'bg-warning/10 text-warning' : 'bg-accent-bg text-accent'
                                    }`}>
                                    {ACTION_LABELS[log.action] || log.action}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
