"use client";

import { ShieldAlert } from "lucide-react";

export default function LogsPage() {
    const logs = [
        { time: "2026-03-06 04:30:12", event: "Actualización de Tarifas", status: "success", user: "IA-SYSTEM" },
        { time: "2026-03-06 03:15:45", event: "Importación de CSV", status: "warning", user: "Admin" },
        { time: "2026-03-06 02:22:11", event: "Sincronización API OMIE", status: "success", user: "SYSTEM" },
        { time: "2026-03-05 23:59:00", event: "Backup de Base de Datos", status: "success", user: "SYSTEM" },
    ];

    return (
        <div className="space-y-8">
            <div className="space-y-1">
                <h1 className="text-2xl font-800 dark:text-white uppercase tracking-tight">Logs del Sistema</h1>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest">Actividad técnica del motor de comparación</p>
            </div>

            <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-warning shrink-0 mt-0.5" />
                <p className="text-xs font-bold text-amber-800 dark:text-warning leading-relaxed">
                    Datos de ejemplo — este sistema todavía no registra actividad real. La lista de abajo es un placeholder para visualizar el diseño.
                </p>
            </div>

            <div className="premium-card p-8">
                <div className="space-y-4">
                    {logs.map((log, i) => (
                        <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface-2 rounded-xl border border-border gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 shrink-0">{log.time}</span>
                                <div className="space-y-0.5">
                                    <p className="text-xs font-bold dark:text-white">{log.event}</p>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase">Usuario: {log.user}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase w-fit ${log.status === 'success' ? 'bg-accent-bg text-accent' : 'bg-warning/10 text-warning'
                                }`}>
                                {log.status}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
