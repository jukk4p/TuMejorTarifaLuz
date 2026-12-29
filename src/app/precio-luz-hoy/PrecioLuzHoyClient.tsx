"use client";

import { useState, useMemo } from "react";
import {
    AlertCircle, Info, Download, Check,
    WashingMachine, Utensils, Car, Flame, Wind, Thermometer, TrendingDown
} from "lucide-react";
import Link from "next/link";
import PriceClock from "./PriceClock";
import { ElectricityPriceData, getPriceTramo } from "@/lib/energy-prices";

interface BetterPriceData extends ElectricityPriceData {
    pricesArray: {
        hour: string;
        price: number;
        isCheap: boolean;
        hourNum: number;
    }[];
}

export default function PrecioLuzHoyClient({ data, initialHour }: { data: BetterPriceData; initialHour: number }) {
    const [selectedHour, setSelectedHour] = useState(initialHour);

    const stats = {
        min: data.min,
        avg: data.average,
        max: data.max
    };

    const downloadCSV = () => {
        if (!data.pricesArray.length) return;

        const headers = ["Hora", "Precio (€/kWh)", "Tramo", "vs Media (%)"];
        const rows = data.pricesArray.map(p => {
            const { tramo } = getPriceTramo(p.price, stats.avg);
            const vsMedia = (((p.price - stats.avg) / stats.avg) * 100).toFixed(2);
            return [`${String(p.hourNum).padStart(2, '0')}:00`, p.price.toFixed(5), tramo, `${vsMedia}%`];
        });

        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `precio-luz-hoy-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Las 3 horas más baratas del día son las mismas para cualquier electrodoméstico
    // (el precio depende de la hora, no del aparato): se muestran una sola vez en el
    // aviso de ventana barata, y cada tarjeta solo aporta su propio coste estimado.
    const cheapestWindow = useMemo(() => {
        const sorted = data.pricesArray.toSorted((a, b) => a.price - b.price);
        const best3 = sorted.slice(0, 3).map(h => h.hourNum).sort((a, b) => a - b);
        const avgPrice = best3.length
            ? best3.reduce((sum, h) => sum + (data.pricesArray.find(p => p.hourNum === h)?.price || 0), 0) / best3.length
            : 0;
        return {
            hoursList: best3.map(h => `${String(h).padStart(2, '0')}:00`).join(", "),
            avgPrice
        };
    }, [data.pricesArray]);

    const formatKwhPrice = (val: number) =>
        val.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

    const formatPct = (val: number) =>
        val.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const appliances = useMemo(() => [
        { id: 'wash', name: 'Lavadora', consumption: 1, icon: <WashingMachine size={16} /> },
        { id: 'dish', name: 'Lavavajillas', consumption: 1.2, icon: <Utensils size={16} /> },
        { id: 'car', name: 'Coche eléctrico', consumption: 7, icon: <Car size={16} /> },
        { id: 'oven', name: 'Horno', consumption: 1.5, icon: <Flame size={16} /> },
        { id: 'ac', name: 'Aire acondicionado', consumption: 1.2, icon: <Wind size={16} /> },
        { id: 'water', name: 'Acumulador de agua', consumption: 2, icon: <Thermometer size={16} /> },
    ].map(app => ({
        ...app,
        estCost: (cheapestWindow.avgPrice * app.consumption).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    })), [cheapestWindow]);

    const getBadgeStyle = (price: number) => {
        const ratio = price / data.average;
        if (ratio < 0.8) return { label: "BAJO", classes: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" };
        if (ratio > 1.2) return { label: "ALTO", classes: "bg-rose-500/10 text-rose-700 dark:text-rose-400" };
        return { label: "MEDIO", classes: "bg-amber-500/10 text-amber-700 dark:text-amber-400" };
    };

    const currentBadge = getBadgeStyle(data.current);

    return (
        <main className="min-h-screen bg-background pt-6 sm:pt-8 pb-14 sm:pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* 1. Header & Quick Context */}
                <div className="text-center max-w-4xl mx-auto mb-12 space-y-6">
                    <h1 className="text-4xl md:text-7xl font-900 text-text-primary leading-[1.1] tracking-tight">
                        Analizador de <span className="text-primary italic">Precio Hoy</span>
                    </h1>

                    {/* Block 0: Quick metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
                        <div className="bg-surface border border-border/60 rounded-[1.25rem] p-4 flex flex-col items-start shadow-sm">
                            <span className="text-[11px] text-text-secondary font-bold uppercase tracking-wider mb-1">Precio ahora</span>
                            <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="text-xl font-900 text-text-primary tabular-nums">{formatKwhPrice(data.current)}</span>
                                <span className="text-xs font-bold text-text-muted">€/kWh</span>
                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-black tracking-tighter ${currentBadge.classes}`}>
                                    {currentBadge.label}
                                </span>
                            </div>
                        </div>
                        <div className="bg-surface border border-border/60 rounded-[1.25rem] p-4 flex flex-col items-start shadow-sm">
                            <span className="text-[11px] text-text-secondary font-bold uppercase tracking-wider mb-1">Mínimo hoy</span>
                            <div className="flex items-baseline">
                                <span className="text-xl font-900 text-text-primary tabular-nums">{formatKwhPrice(data.min)}</span>
                                <span className="text-xs font-bold text-text-muted ml-1">€/kWh</span>
                            </div>
                        </div>
                        <div className="bg-surface border border-border/60 rounded-[1.25rem] p-4 flex flex-col items-start shadow-sm">
                            <span className="text-[11px] text-text-secondary font-bold uppercase tracking-wider mb-1">Máximo hoy</span>
                            <div className="flex items-baseline">
                                <span className="text-xl font-900 text-text-primary tabular-nums">{formatKwhPrice(data.max)}</span>
                                <span className="text-xs font-bold text-text-muted ml-1">€/kWh</span>
                            </div>
                        </div>
                        <div className="bg-surface border border-border/60 rounded-[1.25rem] p-4 flex flex-col items-start shadow-sm">
                            <span className="text-[11px] text-text-secondary font-bold uppercase tracking-wider mb-1">Media jornada</span>
                            <div className="flex items-baseline">
                                <span className="text-xl font-900 text-text-primary tabular-nums">{formatKwhPrice(data.average)}</span>
                                <span className="text-xs font-bold text-text-muted ml-1">€/kWh</span>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs font-medium text-text-muted text-balance max-w-md mx-auto leading-relaxed">
                        <Info size={14} className="inline-block text-primary mr-1.5 -mt-0.5 align-middle" aria-hidden="true" />
                        Precios oficiales PVPC (REE/OMIE) · Antes de impuestos (IEE + IVA)
                    </p>

                {/* SEO Paragraph */}
                <p className="text-base text-text-secondary leading-relaxed max-w-2xl mx-auto pt-8">
                    Mantente informado sobre el <strong>precio de la luz hoy en España</strong> en tiempo real con nuestra avanzada herramienta de análisis. 
                    Este monitor dinámico utiliza los datos oficiales publicados por OMIE para ofrecerte el <strong>precio kWh hoy en España</strong> bajo la 
                    modalidad de la tarifa regulada (<strong>PVPC hoy</strong>), fundamental para cualquier hogar que busque optimizar su consumo. 
                    Nuestra consola te ayuda a identificar rápidamente las <strong>horas baratas luz hoy</strong> para que puedas programar tus 
                    electrodomésticos más pesados, como lavadoras o sistemas de climatización, en los tramos más económicos del pool eléctrico. 
                    Anticipa las variaciones del mercado mayorista, evita los picos de demanda máxima y consigue un ahorro real y tangible en tu 
                    factura eléctrica mensual siguiendo las tendencias de la jornada actual.
                </p>
                </div>

                {/* 2. Interactive Clock */}
                <div className="mb-24">
                    <PriceClock 
                        pricesArray={data.pricesArray} 
                        currentHour={initialHour} 
                        selectedHour={selectedHour}
                        onHourChange={setSelectedHour}
                        stats={stats}
                    />
                </div>

                {/* 3. 24h Table Section */}
                <div className="mb-24 mt-32">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">
                        <h2 className="text-3xl font-900 text-text-primary tracking-tight">Precios hora a hora — hoy</h2>
                        <button 
                            onClick={downloadCSV}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-surface border border-border rounded-xl text-xs font-black uppercase text-text-primary hover:bg-slate-100 transition-all shadow-sm"
                        >
                            <Download size={16} /> Descargar CSV
                        </button>
                    </div>

                    <div className="overflow-hidden bg-white dark:bg-surface rounded-3xl border border-border shadow-2xl">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-surface-2 border-b border-border">
                                    <th className="px-3 sm:px-6 py-4 sm:py-5 text-[11px] font-black text-text-secondary uppercase tracking-wider sm:tracking-widest">Hora</th>
                                    <th className="px-3 sm:px-6 py-4 sm:py-5 text-[11px] font-black text-text-secondary uppercase tracking-wider sm:tracking-widest">Precio €/kWh</th>
                                    <th className="px-3 sm:px-6 py-4 sm:py-5 text-[11px] font-black text-text-secondary uppercase tracking-wider sm:tracking-widest" title="Tramo horario: Valle (barato), Llano (normal) o Punta (caro)">Tramo</th>
                                    <th className="px-3 sm:px-6 py-4 sm:py-5 text-[11px] font-black text-text-secondary uppercase tracking-wider sm:tracking-widest hidden md:table-cell">vs Media</th>
                                    <th className="px-3 sm:px-6 py-4 sm:py-5 text-[11px] font-black text-text-secondary uppercase tracking-wider sm:tracking-widest hidden md:table-cell">Recomendación</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.pricesArray.map((p, i) => {
                                    const hNum = p.hourNum;
                                    const isCurrent = initialHour === hNum;
                                    const isSelected = selectedHour === hNum;
                                    const diff = ((p.price - stats.avg) / stats.avg) * 100;

                                    const { tramo: tramoType, action: actionText, isCheap, isExpensive } = getPriceTramo(p.price, stats.avg);
                                    let priceColor = "text-text-primary";
                                    if (isCheap) priceColor = "text-emerald-700 dark:text-emerald-400";
                                    else if (isExpensive) priceColor = "text-rose-700 dark:text-rose-400";
                                    else if (diff < 0) priceColor = "text-amber-700 dark:text-amber-400";

                                    const tramoBadge = tramoType === "Valle" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : tramoType === "Punta" ? "bg-rose-500/10 text-rose-700 dark:text-rose-400" : "bg-warning/10 text-amber-700 dark:text-amber-400";

                                    return (
                                        <tr
                                            key={i}
                                            onClick={() => setSelectedHour(hNum)}
                                            className={`group cursor-pointer border-b border-border transition-all hover:bg-slate-50 dark:hover:bg-white/5
                                                ${isCurrent ? 'bg-primary/5' : ''}
                                                ${isSelected && !isCurrent ? 'bg-primary/10' : ''}
                                            `}
                                        >
                                            <td className="px-3 sm:px-6 py-3.5 sm:py-4 font-bold text-sm text-text-primary tabular-nums">
                                                <span className="inline-flex flex-col sm:flex-row sm:items-center items-start gap-1 sm:gap-2">
                                                    <span className="whitespace-nowrap">{p.hour}</span>
                                                    {isCurrent && <span className="px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-black uppercase bg-primary/10 text-primary leading-none">Ahora</span>}
                                                </span>
                                            </td>
                                            <td className={`px-3 sm:px-6 py-3.5 sm:py-4 font-900 text-sm tabular-nums whitespace-nowrap ${priceColor}`}>{formatKwhPrice(p.price)}</td>
                                            <td className="px-3 sm:px-6 py-3.5 sm:py-4">
                                                <span className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-tighter whitespace-nowrap ${tramoBadge}`}>
                                                    {tramoType}
                                                </span>
                                            </td>
                                            <td className={`px-3 sm:px-6 py-3.5 sm:py-4 text-xs font-black hidden md:table-cell tabular-nums whitespace-nowrap ${diff < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                                                {diff > 0 ? '+' : ''}{formatPct(diff)}%
                                            </td>
                                            <td className="px-3 sm:px-6 py-3.5 sm:py-4 text-[11px] font-medium text-text-secondary hidden md:table-cell">{actionText}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* 4. Appliances Recommendation */}
                <div className="mb-24 mt-32">
                    <h2 className="text-3xl font-900 text-text-primary tracking-tight mb-4">¿Cuándo encender cada electrodoméstico hoy?</h2>
                    <p className="text-sm text-text-secondary mb-8">
                        La ventana más barata de hoy es <strong className="text-emerald-600">{cheapestWindow.hoursList}</strong>. Cada aparato consume distinto, así que el coste estimado varía aunque la hora ideal sea la misma para todos.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                        {appliances.map((app, i) => (
                            <div key={i} className="bg-surface border border-border/60 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-all min-w-0">
                                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                    {app.icon}
                                </div>
                                <div className="space-y-0.5 min-w-0">
                                    <h3 className="font-700 text-text-primary leading-snug">{app.name}</h3>
                                    <p className="text-xs text-text-secondary tabular-nums">
                                        {app.consumption.toLocaleString("es-ES")} kWh · Coste est.: <span className="font-bold text-text-primary">{app.estCost} €</span>
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 5. Explanatory Blocks */}
                <div className="grid md:grid-cols-3 gap-8 mt-32">
                    <div className="bg-white dark:bg-surface p-8 rounded-3xl border border-border shadow-sm">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                            <AlertCircle size={24} />
                        </div>
                        <h4 className="text-xl font-900 text-text-primary mb-4 tracking-tight">¿Por qué usar el reloj?</h4>
                        <p className="text-sm text-text-secondary leading-relaxed font-medium">
                            Entender visualmente el ciclo diario del mercado eléctrico te permite anticipar las zonas "Valle" y "Punta" de forma intuitiva. Los precios corresponden al mercado regulado (PVPC), que varía cada hora según la demanda y la generación de renovables. Consultar el PVPC es el primer paso para ahorrar sustancialmente en hogares con discriminación horaria.
                        </p>
                    </div>
                    <div className="bg-white dark:bg-surface p-8 rounded-3xl border border-border shadow-sm">
                        <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center text-warning mb-6">
                            <Info size={24} />
                        </div>
                        <h4 className="text-xl font-900 text-text-primary mb-4 tracking-tight">Efecto del Pool</h4>
                        <p className="text-sm text-text-secondary leading-relaxed font-medium">
                            El mercado mayorista (pool) dicta cuánto pagan las comercializadoras por la energía. Si tienes una tarifa de precio fijo, te sirve para monitorizar si lo que pagas está alineado con la realidad del mercado. Si el precio pool es consistentemente más bajo que tu contrato fijo, podrías estar perdiendo dinero y sería el momento ideal para renegociar con tu compañía.
                        </p>
                    </div>
                    <div className="bg-white dark:bg-surface p-8 rounded-3xl border border-border shadow-sm">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 mb-6">
                            <Check size={24} />
                        </div>
                        <h4 className="text-xl font-900 text-text-primary mb-4 tracking-tight">¿Qué es el PVPC?</h4>
                        <p className="text-sm text-text-secondary leading-relaxed font-medium">
                            El Precio Voluntario para el Pequeño Consumidor (PVPC) es el sistema regulado por el Gobierno para contratos inferiores a 10 kW. Su principal ventaja es que repercute directamente el precio real del mercado sin márgenes comerciales ocultos. Es obligatorio para poder solicitar el Bono Social Eléctrico y suele ser la opción más económica a largo plazo si adaptas tus consumos.
                        </p>
                    </div>
                </div>

                {/* Final CTA */}
                <div className="mt-32 p-7 sm:p-12 bg-slate-900 rounded-[2.5rem] sm:rounded-[3rem] text-white relative overflow-hidden border border-white/5 shadow-3xl flex flex-col items-center text-center">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                    <h3 className="text-3xl md:text-5xl font-900 mb-5 leading-[1.1] tracking-tight relative z-10">¿Prefieres pagar siempre <span className="text-[#2DD4BF] italic">lo mismo?</span></h3>
                    <p className="text-base sm:text-lg text-slate-300 mb-8 sm:mb-10 leading-relaxed font-medium max-w-2xl relative z-10">Analizamos todas las ofertas de precio fijo del mercado para que te olvides de mirar el reloj y pagues lo mínimo garantizado todos los meses.</p>
                    <Link href="/comparador" className="relative z-10 inline-flex items-center justify-center gap-2.5 px-6 sm:px-10 py-4 sm:py-5 bg-white text-slate-900 text-sm sm:text-base font-900 rounded-2xl sm:rounded-[2rem] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-black/40 whitespace-nowrap">
                        Encuentra tu tarifa fija
                        <TrendingDown className="w-5 h-5 text-primary shrink-0" />
                    </Link>
                </div>
            </div>
        </main>
    );
}
