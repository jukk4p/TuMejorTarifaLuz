"use client";

import Image from "next/image";

import { useEffect, useState } from "react";
import { Tariff, getLogoPath } from "@/lib/tariffs";
import { useTheme } from "next-themes";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "@/lib/firebase";
import { Search, Plus, Edit2, Trash2, SearchX, X, Tag, Zap, CreditCard, Info, Megaphone } from "lucide-react";
import { notifyTariffUpdate } from "@/lib/notifications";
import { useToast } from "@/components/providers/ToastProvider";

export default function TarifasAdminPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get("company") || "");
    const [selectedTariff, setSelectedTariff] = useState<Tariff | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [shouldNotify, setShouldNotify] = useState(false);
    const [notifMessage, setNotifMessage] = useState("");
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const { showToast } = useToast();
    const [TARIFF_DATABASE, setTariffDatabase] = useState<Tariff[]>([]);
    const [loadingTariffs, setLoadingTariffs] = useState(true);

    useEffect(() => {
        setMounted(true);
    }, []);

    const fetchTariffs = async () => {
        setLoadingTariffs(true);
        try {
            const res = await fetch("/api/tariffs");
            const data = await res.json();
            setTariffDatabase(data.tariffs || []);
        } catch (error) {
            console.error("Error al cargar tarifas:", error);
            showToast("No se pudieron cargar las tarifas", "error");
        } finally {
            setLoadingTariffs(false);
        }
    };

    useEffect(() => {
        fetchTariffs();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredTariffs = TARIFF_DATABASE.filter(t =>
        (t.company?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (t.name?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    );

    const openEditor = (tariff?: Tariff) => {
        setSelectedTariff(tariff || {
            company: "",
            name: "",
            type: "Fijo (1 Periodo)",
            p1_kw_day: 0,
            p2_kw_day: 0,
            e1_kwh: 0,
            e2_kwh: 0,
            e3_kwh: 0,
            permanence: false,
            url: "",
            logo_url: ""
        });
        setSelectedIndex(tariff?.id ?? null);
        setShouldNotify(false);
        setNotifMessage("");
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!selectedTariff) return;
        setIsSubmitting(true);
        try {
            const idToken = await auth.currentUser?.getIdToken();
            if (!idToken) throw new Error("Sesión no válida, vuelve a iniciar sesión.");

            const payload = selectedIndex ? { ...selectedTariff, id: selectedIndex } : selectedTariff;

            const res = await fetch("/api/tariffs", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Error al guardar la tarifa");
            }

            if (shouldNotify) {
                await notifyTariffUpdate(
                    selectedTariff.name,
                    selectedTariff.company,
                    notifMessage || "Se han actualizado los precios y condiciones."
                );
            }

            await fetchTariffs();
            setIsModalOpen(false);
            showToast("Tarifa guardada correctamente", "success");
        } catch (error) {
            console.error("Error saving tariff:", error);
            showToast("Error al guardar: " + (error as Error).message, "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id?: string) => {
        if (!id) return;
        if (!confirm("¿Estás seguro de que deseas eliminar esta tarifa de la base de datos?")) return;
        try {
            const idToken = await auth.currentUser?.getIdToken();
            if (!idToken) throw new Error("Sesión no válida, vuelve a iniciar sesión.");

            const res = await fetch(`/api/tariffs/${encodeURIComponent(id)}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${idToken}` },
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Error al eliminar la tarifa");
            }

            await fetchTariffs();
            showToast("Tarifa eliminada", "success");
        } catch (error) {
            console.error("Error deleting tariff:", error);
            showToast("Error al eliminar: " + (error as Error).message, "error");
        }
    };



    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-extrabold tracking-tight dark:text-white uppercase">Explorador de Tarifas</h1>
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">Base de datos técnica del comparador</p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-auto">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Buscar por compañía o nombre..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-surface border border-border rounded-xl pl-10 pr-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none w-full sm:w-64 transition-all"
                        />
                    </div>
                    <button
                        onClick={() => openEditor()}
                        className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4" />
                        Añadir Tarifa
                    </button>
                </div>
            </div>

            <div className="premium-card overflow-hidden !border-none !shadow-lg">
                {/* Mobile card list (<md): the data table below is unusable at phone widths */}
                <div className="md:hidden divide-y divide-slate-50 dark:divide-slate-800">
                    {loadingTariffs && filteredTariffs.length === 0 && (
                        <p className="px-4 py-10 text-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
                            Cargando tarifas...
                        </p>
                    )}
                    {filteredTariffs.map((tariff, i) => (
                        <div key={i} className="p-4 flex items-start gap-3">
                            <div className="w-16 h-9 flex items-center justify-center rounded-lg bg-surface-2 font-bold text-[11px] text-slate-400 border border-border overflow-hidden p-1 shadow-sm shrink-0">
                                {tariff.logo_url ? (
                                    <Image src={tariff.logo_url} alt={tariff.company} width={64} height={36} className="w-full h-full object-contain" />
                                ) : getLogoPath(tariff.company, mounted && resolvedTheme === 'dark') ? (
                                    <Image src={getLogoPath(tariff.company, mounted && resolvedTheme === 'dark')!} alt={tariff.company} width={64} height={36} className="w-full h-full object-contain" />
                                ) : (
                                    (tariff.company || "?").charAt(0)
                                )}
                            </div>
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <p className="text-sm font-bold text-text-secondary truncate">{tariff.company}</p>
                                <p className="text-xs font-medium text-text-secondary truncate">{tariff.name}</p>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-md bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-tighter border border-primary/10">
                                        {tariff.type}
                                    </span>
                                    <span className="font-mono text-xs font-bold text-text-body">{(tariff.e1_kwh ?? 0).toFixed(4)} €</span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1 shrink-0">
                                <button
                                    onClick={() => openEditor(tariff)}
                                    className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-all text-slate-400"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(tariff.id)} className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-all text-slate-400">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-[#fcfdfe] dark:bg-slate-900/50 text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest border-b border-border">
                            <tr>
                                <th className="px-4 md:px-8 py-5 whitespace-nowrap">Distribuidora / Compañía</th>
                                <th className="px-4 md:px-8 py-5 whitespace-nowrap">Nombre Tarifa</th>
                                <th className="px-4 md:px-8 py-5 whitespace-nowrap">Tipo</th>
                                <th className="px-4 md:px-8 py-5 whitespace-nowrap">Punta (P1)</th>
                                <th className="px-4 md:px-8 py-5 whitespace-nowrap text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {loadingTariffs && filteredTariffs.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-8 py-10 text-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
                                        Cargando tarifas...
                                    </td>
                                </tr>
                            )}
                            {filteredTariffs.map((tariff, i) => (
                                <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all group">
                                    <td className="px-4 md:px-8 py-6 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <div className="w-20 h-10 flex items-center justify-center rounded-lg bg-surface-2 font-bold text-[11px] text-slate-400 border border-border overflow-hidden p-1 shadow-sm shrink-0">
                                                {tariff.logo_url ? (
                                                    <Image src={tariff.logo_url} alt={tariff.company} width={80} height={40} className="w-full h-full object-contain" />
                                                ) : getLogoPath(tariff.company, mounted && resolvedTheme === 'dark') ? (
                                                    <Image src={getLogoPath(tariff.company, mounted && resolvedTheme === 'dark')!} alt={tariff.company} width={80} height={40} className="w-full h-full object-contain" />
                                                ) : (
                                                    (tariff.company || "?").charAt(0)
                                                )}
                                            </div>
                                            <span className="text-sm font-bold text-text-secondary">{tariff.company}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 md:px-8 py-6 whitespace-nowrap">
                                        <span className="text-xs font-bold text-text-secondary">{tariff.name}</span>
                                    </td>
                                    <td className="px-4 md:px-8 py-6 whitespace-nowrap">
                                        <span className="px-2.5 py-1 rounded-md bg-primary/5 text-primary text-[11px] font-bold uppercase tracking-tighter border border-primary/10">
                                            {tariff.type}
                                        </span>
                                    </td>
                                    <td className="px-4 md:px-8 py-6 whitespace-nowrap">
                                        <span className="font-mono text-xs font-bold text-text-body">{(tariff.e1_kwh ?? 0).toFixed(4)} €</span>
                                    </td>
                                    <td className="px-4 md:px-8 py-6 text-right whitespace-nowrap">
                                        <button
                                            onClick={() => openEditor(tariff)}
                                            className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-all text-slate-400"
                                        >
                                            <Edit2 className="w-5 h-5" />
                                        </button>
                                        <button onClick={() => handleDelete(tariff.id)} className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-all text-slate-400 ml-1">
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {!loadingTariffs && filteredTariffs.length === 0 && (
                    <div className="p-20 text-center space-y-4 bg-surface">
                        <div className="w-16 h-16 flex items-center justify-center bg-surface-2 rounded-full mx-auto">
                            <SearchX className="w-10 h-10 text-slate-200" />
                        </div>
                        <p className="text-slate-400 font-bold uppercase text-[11px] tracking-widest">No se encontraron resultados para "{searchTerm}"</p>
                    </div>
                )}
            </div>

            {/* MODAL EDITOR (Drawer Style right side as per image) */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex justify-end animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative w-full max-w-2xl bg-surface h-full shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-500 ease-out">
                        {/* Modal Header */}
                        <div className="p-8 border-b border-border flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-extrabold dark:text-white uppercase tracking-tight">Editor Manual de Tarifas</h2>
                                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                                    Consistencia: <span className="text-primary">backend_schema_v2</span>
                                </p>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        {/* Modal Content - Scrollable */}
                        <div className="flex-1 overflow-y-auto p-8 space-y-12">
                            {/* Section: IDENTIFICATION LABELS */}
                            <section className="space-y-6">
                                <div className="flex items-center gap-3 text-primary">
                                    <Tag className="w-5 h-5" />
                                    <h4 className="text-[11px] font-black uppercase tracking-widest">Etiquetas de Identificación</h4>
                                </div>
                                <div className="grid grid-cols-1 gap-6">
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <label className="text-xs font-bold text-text-secondary">Nombre Distribuidora / Compañía</label>
                                            <span className="text-[11px] font-mono text-primary/50">provider_name</span>
                                        </div>
                                        <div className="flex gap-3">
                                            <div className="flex-1">
                                                <input
                                                    type="text"
                                                    value={selectedTariff?.company || ""}
                                                    onChange={e => setSelectedTariff({ ...selectedTariff!, company: e.target.value })}
                                                    className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                                    placeholder="Ej: Energía Nufri"
                                                />
                                            </div>
                                            <div className="w-20 h-14 bg-surface rounded-xl border border-border flex items-center justify-center p-2 shadow-sm shrink-0">
                                                {selectedTariff?.logo_url ? (
                                                    <Image
                                                        src={selectedTariff.logo_url}
                                                        alt="Custom Preview"
                                                        width={80}
                                                        height={56}
                                                        className="max-h-full max-w-full object-contain transition-all"
                                                    />
                                                ) : getLogoPath(selectedTariff?.company || "", mounted && resolvedTheme === 'dark') ? (
                                                    <Image
                                                        src={getLogoPath(selectedTariff?.company || "", mounted && resolvedTheme === 'dark')!}
                                                        alt="System Preview"
                                                        width={80}
                                                        height={56}
                                                        className="max-h-full max-w-full object-contain transition-all"
                                                    />
                                                ) : (
                                                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-tighter">No Logo</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <label className="text-xs font-bold text-text-secondary">Nombre de la Tarifa</label>
                                            <span className="text-[11px] font-mono text-primary/50">tariff_name</span>
                                        </div>
                                        <input
                                            type="text"
                                            value={selectedTariff?.name || ""}
                                            onChange={e => setSelectedTariff({ ...selectedTariff!, name: e.target.value })}
                                            className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between">
                                                <label className="text-xs font-bold text-text-secondary">URL de Contratación</label>
                                                <span className="text-[11px] font-mono text-primary/50">contract_url</span>
                                            </div>
                                            <input
                                                type="text"
                                                value={selectedTariff?.url || ""}
                                                onChange={e => setSelectedTariff({ ...selectedTariff!, url: e.target.value })}
                                                className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                                placeholder="https://..."
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between">
                                                <label className="text-xs font-bold text-text-secondary">URL del Logo (Opcional)</label>
                                                <span className="text-[11px] font-mono text-primary/50">logo_custom_url</span>
                                            </div>
                                            <input
                                                type="text"
                                                value={selectedTariff?.logo_url || ""}
                                                onChange={e => setSelectedTariff({ ...selectedTariff!, logo_url: e.target.value })}
                                                className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                                placeholder="https://.../logo.png"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-text-secondary">Tipo de Tarifa</label>
                                        <select
                                            value={selectedTariff?.type}
                                            onChange={e => setSelectedTariff({ ...selectedTariff!, type: e.target.value as Tariff['type'] })}
                                            className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none cursor-pointer">
                                            <option value="Fijo (1 Periodo)">Fixed / Fijo</option>
                                            <option value="3 Periodos">3 Periods / Indexado</option>
                                        </select>
                                    </div>
                                </div>
                            </section>

                            {/* Section: POTENCIA */}
                            <section className="space-y-6">
                                <div className="flex items-center gap-3 text-primary">
                                    <Zap className="w-5 h-5 fill-current" />
                                    <h4 className="text-[11px] font-black uppercase tracking-widest">Potencia / Power Capacity</h4>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <label className="text-xs font-bold text-text-secondary">Potencia Punta (P1)</label>
                                            <span className="text-[11px] font-mono text-primary/50">price_power_peak</span>
                                        </div>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">€</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={selectedTariff?.p1_kw_day ?? ""}
                                                onChange={e => setSelectedTariff({ ...selectedTariff!, p1_kw_day: e.target.value.replace(',', '.') as any })}
                                                className="w-full bg-surface-2 border-transparent rounded-xl pl-10 pr-5 py-4 text-sm font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <label className="text-xs font-bold text-text-secondary">Potencia Valle (P2)</label>
                                            <span className="text-[11px] font-mono text-primary/50">price_power_offpeak</span>
                                        </div>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">€</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={selectedTariff?.p2_kw_day ?? ""}
                                                onChange={e => setSelectedTariff({ ...selectedTariff!, p2_kw_day: e.target.value.replace(',', '.') as any })}
                                                className="w-full bg-surface-2 border-transparent rounded-xl pl-10 pr-5 py-4 text-sm font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Section: ENERGIA */}
                            <section className="space-y-6">
                                <div className="flex items-center gap-3 text-primary">
                                    <CreditCard className="w-5 h-5" />
                                    <h4 className="text-[11px] font-black uppercase tracking-widest">Energía / Consumption Rates</h4>
                                </div>
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <label className="text-xs font-bold text-text-secondary">Energía Punta / Única (E1)</label>
                                            <span className="text-[11px] font-mono text-primary/50">price_energy_peak</span>
                                        </div>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={selectedTariff?.e1_kwh ?? ""}
                                                onChange={e => setSelectedTariff({ ...selectedTariff!, e1_kwh: e.target.value.replace(',', '.') as any })}
                                                className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 uppercase">KWH</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between">
                                                <label className="text-xs font-bold text-text-secondary">Energía Llano (E2)</label>
                                                <span className="text-[11px] font-mono text-primary/50">price_energy_mid</span>
                                            </div>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={selectedTariff?.e2_kwh ?? ""}
                                                    onChange={e => setSelectedTariff({ ...selectedTariff!, e2_kwh: e.target.value.replace(',', '.') as any })}
                                                    className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                                />
                                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 uppercase">KWH</span>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between">
                                                <label className="text-xs font-bold text-text-secondary">Energía Valle (E3)</label>
                                                <span className="text-[11px] font-mono text-primary/50">price_energy_offpeak</span>
                                            </div>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={selectedTariff?.e3_kwh ?? ""}
                                                    onChange={e => setSelectedTariff({ ...selectedTariff!, e3_kwh: e.target.value.replace(',', '.') as any })}
                                                    className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                                />
                                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 uppercase">KWH</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Section: NOTA PROMOCIONAL */}
                            <section className="space-y-6">
                                <div className="flex items-center gap-3 text-primary">
                                    <Info className="w-5 h-5" />
                                    <h4 className="text-[11px] font-black uppercase tracking-widest">Nota Promocional (Opcional)</h4>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <label className="text-xs font-bold text-text-secondary">Aviso de precio promocional / condiciones temporales</label>
                                        <span className="text-[11px] font-mono text-primary/50">promoNote</span>
                                    </div>
                                    <textarea
                                        value={selectedTariff?.promoNote || ""}
                                        onChange={e => setSelectedTariff({ ...selectedTariff!, promoNote: e.target.value })}
                                        placeholder="Ej: Precio promocional (-20%) actual: 0,129 €/kWh. Precio base sin descuento: 0,162 €/kWh."
                                        className="w-full bg-surface-2 border-transparent rounded-xl px-5 py-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all min-h-[90px]"
                                    ></textarea>
                                </div>
                            </section>

                            {/* Warning Box */}
                            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 flex items-start gap-4">
                                <div className="text-primary mt-1">
                                    <Info className="w-5 h-5" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-text-primary uppercase">Aviso de Sincronización</p>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                                        Este cambio se guarda en la base de datos y el comparador público lo mostrará en la próxima carga de página, sin necesidad de desplegar el sitio.
                                    </p>
                                </div>
                            </div>

                            {/* Section: NOTIFICACIÓN */}
                            <section className="space-y-6 bg-surface-2 p-6 rounded-2xl border border-dashed border-border">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-primary">
                                        <Megaphone className="w-5 h-5" />
                                        <h4 className="text-[11px] font-black uppercase tracking-widest">Notificar a Usuarios</h4>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            className="sr-only peer" 
                                            checked={shouldNotify}
                                            onChange={() => setShouldNotify(!shouldNotify)}
                                        />
                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                                    </label>
                                </div>
                                
                                {shouldNotify && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-text-secondary uppercase">Mensaje de la Notificación</label>
                                            <textarea 
                                                value={notifMessage}
                                                onChange={(e) => setNotifMessage(e.target.value)}
                                                placeholder="Ej: Bajada de precios en el tramo valle..."
                                                className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all min-h-[100px]"
                                            ></textarea>
                                            <p className="text-[11px] text-slate-400 italic">Este mensaje aparecerá en la campana de notificaciones de todos los usuarios registrados.</p>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-8 border-t border-border bg-[#fcfdfe] dark:bg-slate-900/50 grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="w-full bg-surface-2 border border-border text-text-body font-bold py-4 rounded-xl text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isSubmitting}
                                className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-4 rounded-xl text-xs uppercase tracking-widest shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {isSubmitting ? "Guardando..." : "Guardar Registro"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
