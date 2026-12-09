"use client";

import { getLogoPath } from "@/lib/tariffs";
import { useTariffs } from "@/hooks/useTariffs";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, BadgeCheck, Building2, Clock, PlusCircle, RefreshCcw, Megaphone, AlertCircle, TrendingDown, TrendingUp, CheckCircle2, X, ShieldAlert } from "lucide-react";
import { db } from "@/lib/firebase";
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
    const { tariffs: TARIFF_DATABASE } = useTariffs();
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [snapshot, setSnapshot] = useState<Tariff[] | null>(null);
    const [changes, setChanges] = useState<TariffChange[]>([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [postToSocial, setPostToSocial] = useState(false);
    const [socialStatus, setSocialStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
    const [customSocialMessage, setCustomSocialMessage] = useState("");
    const [isSendingCustom, setIsSendingCustom] = useState(false);
    const [showSyncConfirm, setShowSyncConfirm] = useState(false);
    const [showGlobalNoticeModal, setShowGlobalNoticeModal] = useState(false);
    const [globalNoticeTitle, setGlobalNoticeTitle] = useState("");
    const [globalNoticeMessage, setGlobalNoticeMessage] = useState("");
    const [isSendingGlobalNotice, setIsSendingGlobalNotice] = useState(false);
    const { showToast } = useToast();

    useEffect(() => {
        setMounted(true);
        fetchSnapshot();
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
                    const socialRes = await fetch('/api/admin/social', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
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

    const handleManualSocialPost = async () => {
        if (!customSocialMessage.trim()) return;
        setIsSendingCustom(true);
        try {
            const finalMessage = `${customSocialMessage}\n\n¡Compara ya: https://www.tumejortarifaluz.es !`;
            const socialRes = await fetch('/api/admin/social', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: "Anuncio Manual",
                    message: finalMessage,
                    count: 1
                })
            });
            if (socialRes.ok) {
                showToast("Anuncio enviado", "success", "Se ha publicado con éxito en redes sociales.");
                setCustomSocialMessage("");
            } else {
                const errorData = await socialRes.json();
                showToast("Error al enviar el anuncio", "error", errorData.error || socialRes.statusText);
            }
        } catch (err) {
            console.error("Manual social post failed:", err);
            showToast("Error de conexión", "error", "No se pudo contactar con el servicio de redes sociales.");
        } finally {
            setIsSendingCustom(false);
        }
    };

    const handleSendGlobalNotice = async () => {
        if (!globalNoticeTitle.trim() || !globalNoticeMessage.trim()) return;
        setIsSendingGlobalNotice(true);
        try {
            await notifySystemUpdate(globalNoticeTitle.trim(), globalNoticeMessage.trim());
            showToast("Notificación global enviada", "success");
            setShowGlobalNoticeModal(false);
            setGlobalNoticeTitle("");
            setGlobalNoticeMessage("");
        } catch (error) {
            showToast("Error al enviar la notificación", "error", (error as any).message);
        } finally {
            setIsSendingGlobalNotice(false);
        }
    };


    const totalTariffs = TARIFF_DATABASE.length;
    const totalCompanies = new Set(TARIFF_DATABASE.map(t => t.company)).size;

    const massChangeRatio = totalTariffs > 0 ? changes.length / totalTariffs : 0;
    const isMassChange = massChangeRatio > MASS_CHANGE_WARNING_RATIO;

    const stats = [
        { label: "Total Tarifas", value: totalTariffs, color: "text-primary", bg: "bg-primary/10", icon: Archive },
        { label: "Compañías", value: totalCompanies, color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-500/10", icon: Building2 },
        { label: "Servicio Cloud", value: "Online", color: "text-accent", bg: "bg-accent-bg", icon: BadgeCheck },
        { label: "Sincronización", value: "Auto", color: "text-amber-700 dark:text-warning", bg: "bg-warning/10", icon: Clock },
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
                        <div className="space-y-1">
                            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <p className={`text-3xl font-extrabold ${stat.color}`}>{stat.value}</p>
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
                        <div className="px-8 py-6 border-b border-border flex justify-between items-center bg-surface">
                            <div>
                                <h3 className="font-extrabold text-lg dark:text-white">Últimas Tarifas Añadidas</h3>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">Sincronización en tiempo real con la nube</p>
                            </div>
                            <button 
                                onClick={() => router.push("/admin/dashboard/tarifas")}
                                className="text-xs font-bold text-primary hover:underline hover:translate-x-1 transition-transform cursor-pointer"
                            >
                                Ver base completa →
                            </button>
                        </div>
                        <div className="overflow-x-auto bg-surface">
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
                                    <p className="text-[11px] text-amber-800 dark:text-warning/80 font-black uppercase tracking-widest">data.json vs cloud snapshot</p>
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

                    {/* Manual Social Media Megaphone */}
                    <div className="premium-card p-8 space-y-6 border-2 border-primary/20 shadow-xl shadow-primary/5 bg-surface/50 backdrop-blur-sm">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary rounded-2xl text-white shadow-lg shadow-primary/20">
                                    <Megaphone className="w-6 h-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-black text-lg dark:text-white uppercase leading-none">Megáfono de Redes Sociales</h3>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest">Envío directo a Make.com (Facebook / X)</p>
                                </div>
                            </div>
                            {/* Character counter including the appended link (+42 chars) */}
                            <div className="text-right">
                                <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                                    (customSocialMessage.length + 42) > 280 
                                        ? 'bg-red-500/10 text-red-500 border-red-500/20 animate-pulse' 
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-transparent'
                                }`}>
                                    X: {customSocialMessage.length + 42}/280
                                </span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="relative">
                                <textarea
                                    value={customSocialMessage}
                                    onChange={(e) => setCustomSocialMessage(e.target.value)}
                                    placeholder="Escribe el mensaje para redes sociales aquí..."
                                    className="w-full h-32 bg-surface rounded-2xl p-4 text-xs font-medium border border-border focus:border-primary/50 outline-none transition-all resize-none dark:text-white shadow-inner"
                                />
                            </div>
                            
                            <div className="flex flex-wrap gap-2">
                                <button 
                                    onClick={() => setCustomSocialMessage("🆕 ¡NUEVAS TARIFAS! Acabamos de añadir a ATULADO con sus mejores tarifas Milenial y Senior. ⚡")}
                                    className="px-3 py-1.5 bg-primary/10 text-primary text-[10px] font-black uppercase rounded-lg hover:bg-primary/20 transition-colors border border-primary/10 cursor-pointer"
                                >
                                    + Preset Atulado
                                </button>
                                <button 
                                    onClick={() => setCustomSocialMessage("📉 ¡MEJORA DE PRECIO! Hemos actualizado nuestra base de datos con las tarifas más baratas del día. ⚡")}
                                    className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 text-[10px] font-black uppercase rounded-lg hover:bg-emerald-500/20 transition-colors border border-emerald-500/10 cursor-pointer"
                                >
                                    + Preset Bajada
                                </button>
                                <button 
                                    onClick={() => setCustomSocialMessage("⚡ ¡Comparador de luz actualizado! Calcula tu ahorro con los nuevos impuestos reales: 📈 IVA al 21% e IEE al 5,11%.")}
                                    className="px-3 py-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-500 text-[10px] font-black uppercase rounded-lg hover:bg-amber-500/20 transition-colors border border-amber-500/10 cursor-pointer"
                                >
                                    + Preset Impuestos
                                </button>
                                <button 
                                    onClick={() => setCustomSocialMessage("")}
                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-black uppercase rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                                >
                                    Limpiar
                                </button>
                            </div>

                            <button
                                onClick={handleManualSocialPost}
                                disabled={isSendingCustom || !customSocialMessage.trim()}
                                className="w-full bg-primary hover:bg-primary/90 text-white font-black py-4 rounded-2xl shadow-xl shadow-primary/30 transition-all active:scale-95 flex items-center justify-center gap-2 text-xs uppercase tracking-widest disabled:opacity-50 disabled:scale-100 cursor-pointer"
                            >
                                {isSendingCustom ? <RefreshCcw className="animate-spin w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
                                Publicar Anuncio Manual en Redes
                            </button>
                        </div>
                    </div>

                    <div className="premium-card p-8 space-y-8">
                        <div>
                            <h3 className="font-extrabold text-lg dark:text-white leading-none">Acciones de Control</h3>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest mt-2">Herramientas operativas</p>
                        </div>
                        
                        <div className="space-y-3">
                            <button
                                onClick={() => router.push("/admin/dashboard/tarifas")}
                                className="w-full flex items-center gap-4 p-4 bg-surface-2 rounded-2xl hover:bg-primary/10 hover:text-primary transition-all group border border-transparent hover:border-primary/20"
                            >
                                <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl group-hover:bg-primary group-hover:text-white transition-colors shadow-sm">
                                    <PlusCircle className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-widest">Nueva Tarifa</span>
                            </button>
                            
                            <button
                                onClick={() => setShowGlobalNoticeModal(true)}
                                className="w-full flex items-center gap-4 p-4 bg-primary/5 rounded-2xl hover:bg-primary/10 text-primary transition-all group border border-dashed border-primary/20"
                            >
                                <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl group-hover:bg-primary group-hover:text-white transition-colors shadow-sm">
                                    <Megaphone className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-widest">Enviar Aviso Global</span>
                            </button>

                            <button
                                onClick={() => router.push("/admin/dashboard/notificaciones")}
                                className="w-full flex items-center gap-4 p-4 bg-surface-2 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all group border border-border"
                            >
                                <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-colors shadow-sm">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-widest">Historial Avisos</span>
                            </button>
                        </div>
                    </div>

                    <div className="p-6 bg-surface-2 rounded-[2rem] border border-border">
                        <p className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest mb-3">CONSEJO DE SEGURIDAD</p>
                        <p className="text-xs text-text-secondary leading-relaxed font-medium">
                            Cualquier cambio en las tarifas o notificaciones globales es <strong className="font-black">irreversible</strong> y afecta a todos los usuarios registrados en tiempo real.
                        </p>
                    </div>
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

            {/* Global notice modal (F4) — replaces the previous window.prompt() flow */}
            {showGlobalNoticeModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => !isSendingGlobalNotice && setShowGlobalNoticeModal(false)} />
                    <div className="relative bg-surface rounded-[2rem] shadow-2xl border border-border w-full max-w-lg p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary rounded-2xl text-white shadow-lg shadow-primary/20">
                                    <Megaphone className="w-6 h-6" />
                                </div>
                                <h3 className="font-black text-lg dark:text-white uppercase">Enviar Aviso Global</h3>
                            </div>
                            <button onClick={() => setShowGlobalNoticeModal(false)} className="text-slate-400 hover:text-text-primary transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">Título</label>
                                <input
                                    type="text"
                                    value={globalNoticeTitle}
                                    onChange={(e) => setGlobalNoticeTitle(e.target.value)}
                                    placeholder="Ej: Nuevas Tarifas Disponibles"
                                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-primary/50 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">Mensaje</label>
                                <textarea
                                    value={globalNoticeMessage}
                                    onChange={(e) => setGlobalNoticeMessage(e.target.value)}
                                    placeholder="Ej: Hemos añadido 10 nuevas tarifas al comparador."
                                    rows={4}
                                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-primary/50 resize-none dark:text-white"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowGlobalNoticeModal(false)}
                                disabled={isSendingGlobalNotice}
                                className="flex-1 py-3 rounded-2xl border border-border font-bold text-sm text-text-secondary hover:bg-surface-2 transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSendGlobalNotice}
                                disabled={isSendingGlobalNotice || !globalNoticeTitle.trim() || !globalNoticeMessage.trim()}
                                className="flex-1 py-3 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-sm uppercase tracking-widest transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSendingGlobalNotice ? <RefreshCcw className="animate-spin w-4 h-4" /> : null}
                                Enviar a todos
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
