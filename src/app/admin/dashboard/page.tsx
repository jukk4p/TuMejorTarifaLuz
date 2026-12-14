"use client";

import { getLogoPath, getTariffsLastUpdated, formatTariffsUpdatedLabel } from "@/lib/tariffs";
import { useTariffs } from "@/hooks/useTariffs";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Building2, Clock, RefreshCcw, Megaphone, AlertCircle, TrendingDown, TrendingUp, CheckCircle2, ShieldAlert, Database } from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Tariff } from "@/lib/tariffs";
import { notifySystemUpdate } from "@/lib/notifications";
import { useToast } from "@/components/providers/ToastProvider";

const DIFF_TOLERANCE = 0.0001;
const MASS_CHANGE_WARNING_RATIO = 0.3;

interface PriceChange {
    label: string;
    oldValue: number;
    newValue: number;
}

interface TariffChange {
    tariff: Tariff;
    changes: PriceChange[];
}

export default function DashboardPage() {
    const router = useRouter();
    const { tariffs: TARIFF_DATABASE, source: tariffsSource } = useTariffs();
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [snapshot, setSnapshot] = useState<Tariff[] | null>(null);
    const [changes, setChanges] = useState<TariffChange[]>([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [postToSocial, setPostToSocial] = useState(false);
    const [socialStatus, setSocialStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
    const [showSyncConfirm, setShowSyncConfirm] = useState(false);
    const { showToast } = useToast();

    useEffect(() => {
        setMounted(true);
    }, []);

    const fetchSnapshot = async () => {
        try {
            const docRef = doc(db, "system_state", "tariffs_snapshot");
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data().tariffs as Tariff[];
                setSnapshot(data);
                compareTariffs(data);
            } else {
                // First time, create snapshot
                await setDoc(docRef, { tariffs: TARIFF_DATABASE });
                setSnapshot(TARIFF_DATABASE);
            }
        } catch (error) {
            console.error("Error fetching snapshot:", error);
        }
    };

    const compareTariffs = (snap: Tariff[]) => {
        const detectedChanges: TariffChange[] = [];
        TARIFF_DATABASE.forEach(current => {
            const prev = snap.find(s => s.name === current.name && s.company === current.company);
            if (prev) {
                const diffs: PriceChange[] = [];
                const fields: { key: keyof Tariff, label: string }[] = [
                    { key: 'e1_kwh', label: 'Energía Punta (E1)' },
                    { key: 'e2_kwh', label: 'Energía Llano (E2)' },
                    { key: 'e3_kwh', label: 'Energía Valle (E3)' },
                    { key: 'p1_kw_day', label: 'Potencia Punta (P1)' },
                    { key: 'p2_kw_day', label: 'Potencia Valle (P2)' },
                    { key: 'surplus_kwh', label: 'Excedentes (€/kWh)' }
                ];

                fields.forEach(f => {
                    const oldVal = prev[f.key] !== undefined ? Number(prev[f.key]) : undefined;
                    const newVal = current[f.key] !== undefined ? Number(current[f.key]) : undefined;

                    if (oldVal !== undefined && newVal !== undefined && Math.abs(oldVal - newVal) > DIFF_TOLERANCE) {
                        diffs.push({
                            label: f.label,
                            oldValue: oldVal,
                            newValue: newVal
                        });
                    }
                });

                if (diffs.length > 0) {
                    detectedChanges.push({
                        tariff: current,
                        changes: diffs
                    });
                }
            }
        });
        setChanges(detectedChanges);
    };

    useEffect(() => {
        // Se repite cuando useTariffs pasa del snapshot estático a los datos
        // en vivo de /api/tariffs, para no comparar contra el catálogo antiguo.
        fetchSnapshot();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [TARIFF_DATABASE]);

    const handleSyncAndNotify = async () => {
        if (changes.length === 0) return;
        setIsSyncing(true);
        try {
            // 1. Send Notification
            const changeMessages = changes.map(c => {
                const header = `${c.tariff.company.toUpperCase()} · ${c.tariff.name.toUpperCase()}`;
                const details = c.changes.map(d => {
                    const icon = d.label.includes('Energía') ? '⚡' : d.label.includes('Potencia') ? '🔌' : '☀️';
                    return `${icon} ${d.label}: ${d.oldValue.toFixed(4)}€ → ${d.newValue.toFixed(4)}€`;
                }).join('\n');
                return `${header}\n${details}`;
            }).join('\n\n');
            
            const title = changes.length === 1 
                ? `Cambio de precios en ${changes[0].tariff.company}` 
                : "Actualización múltiple de precios";
            
            await notifySystemUpdate(title, changeMessages, changes);

            // 2. Update Snapshot
            const docRef = doc(db, "system_state", "tariffs_snapshot");
            await setDoc(docRef, { tariffs: TARIFF_DATABASE });

            // 3. Social Media Dispatch (Optional)
            if (postToSocial) {
                setSocialStatus('sending');
                try {
                    const idToken = await auth.currentUser?.getIdToken();
                    if (!idToken) throw new Error("Sesión no válida, vuelve a iniciar sesión.");
                    const socialRes = await fetch('/api/admin/social', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
                        body: JSON.stringify({
                            title,
                            message: changeMessages,
                            count: changes.length
                        })
                    });
                    if (socialRes.ok) {
                        setSocialStatus('success');
                    } else {
                        setSocialStatus('error');
                    }
                } catch (err) {
                    console.error("Social post failed:", err);
                    setSocialStatus('error');
                }
            }

            setSnapshot(TARIFF_DATABASE);
            setChanges([]);
            setShowSyncConfirm(false);

            const successMsg = postToSocial && socialStatus !== 'error'
                ? "Sincronización completada, notificaciones enviadas y redes sociales actualizadas."
                : "Sincronización completada y notificaciones enviadas.";

            showToast("Sincronización completada", "success", successMsg);
        } catch (error) {
            showToast("Error al sincronizar", "error", (error as any).message);
        } finally {
            setIsSyncing(false);
        }
    };

    const lastUpdatedRaw = formatTariffsUpdatedLabel(getTariffsLastUpdated(TARIFF_DATABASE)).replace(/^Actualizado /, "");
    const lastUpdatedLabel = lastUpdatedRaw.charAt(0).toUpperCase() + lastUpdatedRaw.slice(1);

    const totalTariffs = TARIFF_DATABASE.length;
    const totalCompanies = new Set(TARIFF_DATABASE.map(t => t.company)).size;

    const massChangeRatio = totalTariffs > 0 ? changes.length / totalTariffs : 0;
    const isMassChange = massChangeRatio > MASS_CHANGE_WARNING_RATIO;

    const dbStatusLabel = tariffsSource === 'live' ? "Conectada" : tariffsSource === 'fallback' ? "Copia local" : "Comprobando...";
    const dbStatusColor = tariffsSource === 'live'
        ? "text-emerald-700 dark:text-emerald-400"
        : tariffsSource === 'fallback'
            ? "text-amber-700 dark:text-warning"
            : "text-slate-500";
    const dbStatusBg = tariffsSource === 'live' ? "bg-emerald-500/10" : tariffsSource === 'fallback' ? "bg-warning/10" : "bg-slate-500/10";

    const stats = [
        { label: "Total Tarifas", value: totalTariffs, color: "text-primary", bg: "bg-primary/10", icon: Archive },
        { label: "Compañías", value: totalCompanies, color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-500/10", icon: Building2 },
        { label: "Base de Datos", value: dbStatusLabel, color: dbStatusColor, bg: dbStatusBg, icon: Database },
        { label: "Última Actualización", value: lastUpdatedLabel, color: "text-amber-700 dark:text-warning", bg: "bg-warning/10", icon: Clock },
    ];

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
                <h1 className="text-3xl font-extrabold tracking-tight dark:text-white uppercase">Panel de Control <span className="text-primary">(Admin)</span></h1>
                <p className="text-text-secondary font-medium max-w-2xl">Gestión global de la plataforma, actualización de tarifas y comunicaciones directas con usuarios.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <div key={i} className="premium-card p-6 flex items-center justify-between group overflow-hidden">
                        <div className="space-y-1 min-w-0">
                            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest truncate">{stat.label}</p>
                            <p className={`font-extrabold truncate ${typeof stat.value === "number" ? "text-3xl" : "text-xl"} ${stat.color}`}>{stat.value}</p>
                        </div>
                        <div className={`${stat.bg} ${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                            <stat.icon className="w-6 h-6" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions / Recent Activity */}
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="premium-card overflow-hidden !border-none !shadow-md">
                        <div className="px-4 md:px-8 py-6 border-b border-border flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 bg-surface">
                            <div>
                                <h3 className="font-extrabold text-lg dark:text-white">Últimas Tarifas Añadidas</h3>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">Sincronización en tiempo real con la nube</p>
                            </div>
                            <button
                                onClick={() => router.push("/admin/dashboard/tarifas")}
                                className="text-xs font-bold text-primary hover:underline hover:translate-x-1 transition-transform cursor-pointer self-start sm:self-auto"
                            >
                                Ver base completa →
                            </button>
                        </div>

                        {/* Mobile card list (<md): the data table below is unusable at phone widths */}
                        <div className="md:hidden divide-y divide-slate-50 dark:divide-slate-800 bg-surface">
                            {TARIFF_DATABASE.slice(0, 5).map((tariff, i) => (
                                <div key={i} className="p-4 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-surface-2 flex items-center justify-center border border-border overflow-hidden p-1 shadow-sm shrink-0">
                                        {getLogoPath(tariff.company, mounted && resolvedTheme === 'dark') ? (
                                            <img
                                                src={getLogoPath(tariff.company, mounted && resolvedTheme === 'dark')!}
                                                alt={tariff.company}
                                                className="w-full h-full object-contain"
                                            />
                                        ) : (
                                            (tariff.company || "?").charAt(0)
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-0.5">
                                        <p className="text-sm font-bold dark:text-white truncate">{tariff.company}</p>
                                        <p className="text-xs text-text-secondary font-medium truncate">{tariff.name}</p>
                                    </div>
                                    <div className="text-right shrink-0 space-y-1">
                                        <p className="font-mono text-xs font-bold text-text-primary">{(tariff.e1_kwh ?? 0).toFixed(4)}</p>
                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase">
                                            <div className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400"></div>
                                            OK
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto bg-surface">
                            <table className="w-full text-left">
                                <thead className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest border-b border-border">
                                    <tr>
                                        <th className="px-8 py-4">Empresa</th>
                                        <th className="px-8 py-4">Tarifa</th>
                                        <th className="px-8 py-4">P1 (€/kWh)</th>
                                        <th className="px-8 py-4">Estado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                    {TARIFF_DATABASE.slice(0, 5).map((tariff, i) => (
                                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-surface-2 flex items-center justify-center border border-border overflow-hidden p-1 shadow-sm">
                                                        {getLogoPath(tariff.company, mounted && resolvedTheme === 'dark') ? (
                                                            <img
                                                                src={getLogoPath(tariff.company, mounted && resolvedTheme === 'dark')!}
                                                                alt={tariff.company}
                                                                className="w-full h-full object-contain"
                                                            />
                                                        ) : (
                                                            (tariff.company || "?").charAt(0)
                                                        )}
                                                    </div>
                                                    <p className="text-sm font-bold dark:text-white">{tariff.company}</p>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <p className="text-xs text-text-secondary font-medium">{tariff.name}</p>
                                            </td>
                                            <td className="px-8 py-5 font-mono text-xs font-bold text-text-primary">
                                                {(tariff.e1_kwh ?? 0).toFixed(4)}
                                            </td>
                                            <td className="px-8 py-5">
                                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-black uppercase">
                                                    <div className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400"></div>
                                                    PUBLICADA
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Intelligent Sync Card */}
                    {changes.length > 0 && (
                        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-[2rem] p-8 space-y-6 animate-in zoom-in-95 duration-500">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-warning rounded-2xl text-white shadow-lg shadow-amber-500/20">
                                    <AlertCircle className="w-6 h-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-black text-lg text-amber-900 dark:text-warning uppercase leading-none">Diferencias Detectadas</h3>
                                    <p className="text-[11px] text-amber-800 dark:text-warning/80 font-black uppercase tracking-widest">Catálogo actual vs último snapshot notificado</p>
                                </div>
                            </div>

                            {isMassChange && (
                                <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                                    <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                                    <p className="text-xs font-bold text-red-700 dark:text-red-400 leading-relaxed">
                                        Esto afecta a {changes.length} de {totalTariffs} tarifas ({Math.round(massChangeRatio * 100)}% del catálogo) en todos sus campos. Revisa si es un cambio real antes de confirmar — un porcentaje tan alto suele indicar un snapshot desactualizado o un error de comparación, no un movimiento de mercado real.
                                    </p>
                                </div>
                            )}

                            <div className="space-y-3">
                                {changes.map((change, i) => (
                                    <div key={i} className="flex flex-col bg-surface p-4 rounded-xl border border-amber-200/50 dark:border-amber-900/30 gap-2">
                                        <div className="flex items-center gap-3 border-b border-border dark:border-white/5 pb-2 mb-1">
                                            <TrendingUp size={14} className="text-warning" />
                                            <span className="text-[10px] font-black dark:text-white uppercase truncate">{change.tariff.company} - {change.tariff.name}</span>
                                        </div>
                                        <div className="space-y-1.5">
                                            {change.changes.map((diff, j) => (
                                                <div key={j} className="flex items-center justify-between text-[11px]">
                                                    <span className="text-slate-600 dark:text-slate-400 font-bold uppercase tracking-tight">{diff.label}</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-slate-500 dark:text-slate-400 line-through">{diff.oldValue.toFixed(4)}</span>
                                                        {diff.newValue < diff.oldValue ? (
                                                            <TrendingDown className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden />
                                                        ) : (
                                                            <TrendingUp className="w-3 h-3 text-amber-700 dark:text-warning" aria-hidden />
                                                        )}
                                                        <span className={`font-mono font-black ${diff.newValue < diff.oldValue ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-warning'}`}>
                                                            {diff.newValue.toFixed(4)}€
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-col gap-4">
                                <label className="flex items-center gap-3 p-4 bg-white/50 dark:bg-black/20 rounded-xl cursor-pointer hover:bg-white/80 dark:hover:bg-black/40 transition-colors border border-amber-200/30 dark:border-amber-900/20">
                                    <input 
                                        type="checkbox" 
                                        checked={postToSocial}
                                        onChange={(e) => setPostToSocial(e.target.checked)}
                                        className="w-5 h-5 rounded border-amber-400 text-warning focus:ring-warning"
                                    />
                                    <div className="flex flex-col">
                                        <span className="text-[11px] font-black uppercase tracking-widest text-amber-900 dark:text-warning">Publicar en Facebook y X</span>
                                        <span className="text-[11px] font-medium text-amber-800 dark:text-warning/80 italic">Genera un post automático con los cambios</span>
                                    </div>
                                    <div className="ml-auto flex gap-2">
                                        <div className={`w-2 h-2 rounded-full ${socialStatus === 'success' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : socialStatus === 'error' ? 'bg-red-500' : 'bg-slate-300'}`}></div>
                                    </div>
                                </label>
                            </div>

                            <button
                                onClick={() => setShowSyncConfirm(true)}
                                disabled={isSyncing}
                                className="w-full bg-warning hover:bg-amber-600 text-white font-black py-4 rounded-2xl shadow-xl shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 text-xs uppercase tracking-widest disabled:opacity-50"
                            >
                                {isSyncing ? <RefreshCcw className="animate-spin w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                Sincronizar y Notificar {changes.length} Cambios
                            </button>
                        </div>
                    )}

                    <button
                        onClick={() => router.push("/admin/dashboard/herramientas")}
                        className="w-full premium-card p-8 flex items-center justify-between gap-4 hover:border-primary/30 transition-all group text-left"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary rounded-2xl text-white shadow-lg shadow-primary/20">
                                <Megaphone className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-extrabold text-lg dark:text-white leading-none">Herramientas</h3>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest">Avisos globales, redes sociales y exportación</p>
                            </div>
                        </div>
                        <span className="text-xs font-bold text-primary group-hover:translate-x-1 transition-transform">Ir →</span>
                    </button>
                </div>
            </div>

            {/* Sync & Notify confirmation modal (F1) */}
            {showSyncConfirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => !isSyncing && setShowSyncConfirm(false)} />
                    <div className="relative bg-surface rounded-[2rem] shadow-2xl border border-border w-full max-w-lg p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-warning rounded-2xl text-white shadow-lg shadow-amber-500/20 shrink-0">
                                <ShieldAlert className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-black text-lg dark:text-white uppercase">Confirmar sincronización</h3>
                                <p className="text-xs text-text-secondary font-medium mt-1">Esta acción es irreversible y afecta a usuarios reales.</p>
                            </div>
                        </div>

                        {isMassChange && (
                            <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                                <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                                <p className="text-xs font-bold text-red-700 dark:text-red-400 leading-relaxed">
                                    {changes.length} de {totalTariffs} tarifas ({Math.round(massChangeRatio * 100)}%) están marcadas como cambiadas. Revisa que sea un cambio real antes de continuar.
                                </p>
                            </div>
                        )}

                        <div className="bg-surface-2 rounded-2xl p-4 space-y-2 max-h-48 overflow-y-auto">
                            <p className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">Se enviará una notificación a todos los usuarios sobre:</p>
                            <ul className="space-y-1">
                                {changes.map((c, i) => (
                                    <li key={i} className="text-xs font-bold text-text-primary">{c.tariff.company} — {c.tariff.name} <span className="text-text-secondary font-medium">({c.changes.length} campo{c.changes.length !== 1 ? "s" : ""})</span></li>
                                ))}
                            </ul>
                            {postToSocial && (
                                <p className="text-xs font-bold text-primary pt-2 border-t border-border">También se publicará automáticamente en Facebook y X.</p>
                            )}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowSyncConfirm(false)}
                                disabled={isSyncing}
                                className="flex-1 py-3 rounded-2xl border border-border font-bold text-sm text-text-secondary hover:bg-surface-2 transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSyncAndNotify}
                                disabled={isSyncing}
                                className="flex-1 py-3 rounded-2xl bg-warning hover:bg-amber-600 text-white font-black text-sm uppercase tracking-widest transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSyncing ? <RefreshCcw className="animate-spin w-4 h-4" /> : null}
                                Sí, notificar a todos
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
