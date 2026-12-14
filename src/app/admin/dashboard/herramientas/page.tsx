"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, PlusCircle, RefreshCcw, Clock, Download, X, Wrench } from "lucide-react";
import { useTariffs } from "@/hooks/useTariffs";
import { notifySystemUpdate } from "@/lib/notifications";
import { useToast } from "@/components/providers/ToastProvider";
import { auth } from "@/lib/firebase";

export default function HerramientasPage() {
    const router = useRouter();
    const { tariffs: TARIFF_DATABASE } = useTariffs();
    const { showToast } = useToast();

    const [customSocialMessage, setCustomSocialMessage] = useState("");
    const [isSendingCustom, setIsSendingCustom] = useState(false);
    const [showGlobalNoticeModal, setShowGlobalNoticeModal] = useState(false);
    const [globalNoticeTitle, setGlobalNoticeTitle] = useState("");
    const [globalNoticeMessage, setGlobalNoticeMessage] = useState("");
    const [isSendingGlobalNotice, setIsSendingGlobalNotice] = useState(false);

    const handleManualSocialPost = async () => {
        if (!customSocialMessage.trim()) return;
        setIsSendingCustom(true);
        try {
            const idToken = await auth.currentUser?.getIdToken();
            if (!idToken) throw new Error("Sesión no válida, vuelve a iniciar sesión.");

            const finalMessage = `${customSocialMessage}\n\n¡Compara ya: https://www.tumejortarifaluz.es !`;
            const socialRes = await fetch('/api/admin/social', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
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
            showToast("Error al enviar la notificación", "error", (error as Error).message);
        } finally {
            setIsSendingGlobalNotice(false);
        }
    };

    const handleExportTariffs = () => {
        const blob = new Blob([JSON.stringify(TARIFF_DATABASE, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `tarifas-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
                <h1 className="text-3xl font-extrabold tracking-tight dark:text-white uppercase flex items-center gap-3">
                    <Wrench className="w-7 h-7 text-primary" />
                    Herramientas
                </h1>
                <p className="text-text-secondary font-medium max-w-2xl">Acciones operativas y comunicación directa con usuarios, fuera del flujo diario de edición de tarifas.</p>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    {/* Manual Social Media Megaphone */}
                    <div className="premium-card p-8 space-y-6 border-2 border-primary/20 shadow-xl shadow-primary/5 bg-surface/50 backdrop-blur-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-4 min-w-0">
                                <div className="p-3 bg-primary rounded-2xl text-white shadow-lg shadow-primary/20 shrink-0">
                                    <Megaphone className="w-6 h-6" />
                                </div>
                                <div className="space-y-1 min-w-0">
                                    <h3 className="font-black text-lg dark:text-white uppercase leading-none">Megáfono de Redes Sociales</h3>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest">Envío directo a Make.com (Facebook / X)</p>
                                </div>
                            </div>
                            {/* Character counter including the appended link (+42 chars) */}
                            <div className="text-right shrink-0">
                                <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border whitespace-nowrap ${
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
                </div>

                <div className="space-y-6">
                    <div className="premium-card p-8 space-y-8">
                        <div>
                            <h3 className="font-extrabold text-lg dark:text-white leading-none">Acciones de Control</h3>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest mt-2">Accesos directos operativos</p>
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

                            <button
                                onClick={handleExportTariffs}
                                className="w-full flex items-center gap-4 p-4 bg-surface-2 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all group border border-border"
                            >
                                <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-colors shadow-sm">
                                    <Download className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-widest">Exportar Tarifas (JSON)</span>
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

            {/* Global notice modal */}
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
