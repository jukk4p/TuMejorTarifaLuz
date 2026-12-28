"use client";

import { useMemo } from "react";
import { Zap, TrendingDown, ShieldCheck, ZapOff } from "lucide-react";
import { getPriceTramo } from "@/lib/energy-prices";

interface PriceItem {
    hour: string;
    price: number;
    isCheap: boolean;
    hourNum: number;
}

interface PriceClockProps {
    pricesArray: PriceItem[];
    currentHour: number;
    selectedHour: number;
    onHourChange: (hour: number) => void;
    stats: {
        min: number;
        avg: number;
        max: number;
    }
}

export default function PriceClock({ pricesArray, currentHour, selectedHour, onHourChange, stats }: PriceClockProps) {
    const activeItem = pricesArray.find(p => p.hourNum === selectedHour) || pricesArray[0] || { hour: "00-01", price: 0, isCheap: false, hourNum: 0 };

    // Colores dinámicos basados en el valor relativo
    const getPriceColor = (price: number) => {
        if (price === stats.min) return '#10b981'; // emerald-500
        if (price === stats.max) return '#f43f5e'; // rose-500
        const ratio = (price - stats.min) / (stats.max - stats.min || 1);
        if (ratio < 0.3) return '#10b981';
        if (ratio < 0.7) return '#f59e0b'; // amber-500
        return '#f43f5e';
    };

    const getPriceTailwindColor = (price: number) => {
        if (price === stats.min) return 'text-emerald-500';
        if (price === stats.max) return 'text-warning';
        const ratio = (price - stats.min) / (stats.max - stats.min || 1);
        if (ratio < 0.3) return 'text-emerald-500';
        if (ratio < 0.7) return 'text-warning';
        return 'text-warning';
    };

    // Único criterio de tramo (Valle/Llano/Punta), compartido con la tabla para
    // que el badge, la descripción y las métricas siempre cuenten la misma historia.
    const activeTramo = useMemo(() => getPriceTramo(activeItem.price, stats.avg), [activeItem.price, stats.avg]);

    const formatPrice = (val: number) =>
        val.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

    const formatPct = (val: number) =>
        val.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const getDarkCardPriceColor = () => {
        if (activeTramo.isCheap) return 'text-emerald-400';
        if (activeTramo.isExpensive) return 'text-rose-400';
        return 'text-amber-400';
    };

    const getDynamicDescription = () => {
        if (activeTramo.isCheap) {
            return "Hora ideal para encender lavadora, lavavajillas y cargar el vehículo eléctrico.";
        } else if (activeTramo.isExpensive) {
            return "Hora cara. Pospón lavadora, horno y climatización hasta las horas de menor precio.";
        } else {
            return "Precio en rango normal. Evita los grandes electrodomésticos si puedes esperar a las horas valle.";
        }
    };

    const savingsPercentage = useMemo(() => {
        return (((stats.max - stats.min) / stats.max) * 100).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }, [stats.min, stats.max]);

    // Generar el path del anillo de calor (Heatmap Ring)
    const heatmapSegments = useMemo(() => {
        return pricesArray.map((p, i) => {
            const startAngle = (i * 15) - 90;
            const endAngle = ((i + 1) * 15) - 90;
            const color = getPriceColor(p.price);
            
            // Convertir polares a cartesianas para SVG
            const radius = 155;
            const x1 = 200 + radius * Math.cos(startAngle * Math.PI / 180);
            const y1 = 200 + radius * Math.sin(startAngle * Math.PI / 180);
            const x2 = 200 + radius * Math.cos(endAngle * Math.PI / 180);
            const y2 = 200 + radius * Math.sin(endAngle * Math.PI / 180);
            
            return { x1, y1, x2, y2, color, hour: p.hourNum };
        });
    }, [pricesArray, stats]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Bloque Izquierdo: La Consola Visual */}
            <div className="premium-card p-4 md:p-8 flex flex-col items-center justify-center bg-surface border border-border shadow-2xl relative overflow-hidden min-h-[500px] md:min-h-[600px]">
                {/* Fondo Decorativo */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] opacity-50"></div>
                </div>

                <div className="relative w-full max-w-[400px] aspect-square flex items-center justify-center">
                    <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-2xl">
                        {/* Círculo base con textura */}
                        <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="1" className="text-slate-100 dark:text-slate-800" strokeDasharray="4 8" />
                        
                        {/* Anillo de Calor (Heatmap) — decorativo: los botones de abajo ya cubren la interacción */}
                        {heatmapSegments.map((s, i) => (
                            <path
                                key={i}
                                d={`M ${s.x1} ${s.y1} A 155 155 0 0 1 ${s.x2} ${s.y2}`}
                                fill="none"
                                stroke={s.color}
                                strokeWidth="8"
                                strokeLinecap="round"
                                className="transition-all duration-300 opacity-80 hover:opacity-100 cursor-pointer"
                                onClick={() => onHourChange(s.hour)}
                                aria-hidden="true"
                            />
                        ))}

                        {/* Indicador de hora actual (Punto exterior) */}
                        <circle
                            cx={200 + 175 * Math.cos(((currentHour * 15) - 90) * Math.PI / 180)}
                            cy={200 + 175 * Math.sin(((currentHour * 15) - 90) * Math.PI / 180)}
                            r="6"
                            fill="#0ea5e9"
                            className="animate-pulse"
                            aria-hidden="true"
                        />
                    </svg>

                    {/* Botones de Horas (Posicionados en círculo) */}
                    <div className="absolute inset-0 pointer-events-none">
                        {[...Array(24)].map((_, i) => {
                            const angle = (i * 15) - 90;
                            const isSelected = selectedHour === i;
                            const isCurrent = currentHour === i;
                            const hourData = pricesArray.find(p => p.hourNum === i);
                            const hourTramo = hourData ? getPriceTramo(hourData.price, stats.avg).tramo : null;
                            const hourLabel = `${String(i).padStart(2, '0')}:00${hourData ? `, ${formatPrice(hourData.price)} €/kWh` : ''}${hourTramo ? `, ${hourTramo}` : ''}`;

                            return (
                                <button
                                    key={i}
                                    onClick={() => onHourChange(i)}
                                    aria-label={hourLabel}
                                    aria-pressed={isSelected}
                                    className={`absolute pointer-events-auto w-9 h-9 -ml-[18px] -mt-[18px] rounded-full flex items-center justify-center transition-all duration-500
                                        ${isSelected ? 'scale-125 z-30' : 'hover:scale-110 z-10'}
                                    `}
                                    style={{
                                        left: `${(50 + 36 * Math.cos(angle * Math.PI / 180)).toFixed(4)}%`,
                                        top: `${(50 + 36 * Math.sin(angle * Math.PI / 180)).toFixed(4)}%`
                                    }}
                                >
                                    <div className={`w-full h-full rounded-full flex items-center justify-center text-[11px] font-black transition-all border-2
                                        ${isSelected
                                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-primary'
                                            : 'bg-surface-2 text-text-secondary border-border'
                                        }
                                        ${isCurrent && !isSelected ? 'ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' : ''}
                                    `}>
                                        {i}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Display Central */}
                    <div className="absolute w-[180px] h-[180px] bg-surface backdrop-blur-xl rounded-full border border-border shadow-inner flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[11px] font-black text-text-secondary uppercase tracking-[0.2em] mb-1" title="Tramo horario: Valle (barato), Llano (normal) o Punta (caro)">Tramo</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-900 text-text-primary leading-none">
                                {String(selectedHour).padStart(2, '0')}
                            </span>
                            <span className="text-xl font-black text-primary">:00</span>
                        </div>
                        <div className="mt-4 flex flex-col items-center">
                            <span className={`text-xl font-900 leading-none tabular-nums ${getPriceTailwindColor(activeItem.price)}`}>
                                {formatPrice(activeItem.price)}
                            </span>
                            <span className="text-[11px] font-black text-text-secondary uppercase mt-1">€/kWh</span>
                        </div>
                    </div>
                </div>

                {/* Leyenda Inferior */}
                <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 relative z-10">
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                        <span className="text-[11px] font-black text-text-secondary uppercase tracking-widest">Muy Barato</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-warning"></div>
                        <span className="text-[11px] font-black text-text-secondary uppercase tracking-widest">Normal</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                        <span className="text-[11px] font-black text-text-secondary uppercase tracking-widest">Muy Caro</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></div>
                        <span className="text-[11px] font-black text-text-secondary uppercase tracking-widest">Ahora</span>
                    </div>
                </div>
            </div>

            {/* Bloque Derecho: Análisis y Gráfico de Tendencia */}
            <div className="flex flex-col gap-6">
                <div className="premium-card p-6 sm:p-8 md:p-10 flex-1 flex flex-col bg-slate-900 text-white relative overflow-hidden border border-white/10 shadow-3xl group">
                    <div className="absolute bottom-4 right-4 opacity-5 pointer-events-none">
                        <Zap className="w-24 h-24 md:w-40 md:h-40 rotate-12" />
                    </div>

                    <div className="relative z-10 space-y-6 sm:space-y-8 flex-1">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-xl text-[#2DD4BF] text-[11px] font-black uppercase tracking-wider border border-white/10 whitespace-nowrap">
                                <Zap className="w-3.5 h-3.5 shrink-0" /> Análisis de Energía
                            </div>
                            {activeTramo.isCheap ? (
                                <div className="text-emerald-400 inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <ShieldCheck size={18} className="shrink-0" />
                                    <span className="text-[11px] font-black uppercase">¡Ahorra ahora!</span>
                                </div>
                            ) : activeTramo.isExpensive ? (
                                <div className="text-rose-400 inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <ZapOff size={18} className="shrink-0" />
                                    <span className="text-[11px] font-black uppercase">Carga Elevada</span>
                                </div>
                            ) : (
                                <div className="text-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <Zap size={18} className="shrink-0" />
                                    <span className="text-[11px] font-black uppercase">Precio Normal</span>
                                </div>
                            )}
                        </div>

                        <div className="space-y-5 sm:space-y-6">
                            <div className="flex items-baseline gap-2">
                                <span className={`text-5xl sm:text-6xl md:text-8xl font-900 tracking-tighter tabular-nums transition-colors duration-500 ${getDarkCardPriceColor()}`}>
                                    {formatPrice(activeItem.price)}
                                </span>
                                <span className="text-lg sm:text-xl md:text-2xl font-bold text-slate-300">€/kWh</span>
                            </div>

                            <p className="text-sm font-medium text-slate-300 leading-relaxed max-w-sm">
                                Este tramo horario representa {activeTramo.isCheap ? 'una oportunidad de ahorro' : activeTramo.isExpensive ? 'una zona punta de consumo' : 'un consumo en rango normal'}. {getDynamicDescription()}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-6 sm:pt-8 border-t border-white/10">
                            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1 group/item hover:border-[#2DD4BF]/50 transition-colors">
                                <p className="text-[11px] font-black text-slate-300 uppercase tracking-wider">Variación vs Media</p>
                                <p className={`text-2xl font-black tabular-nums ${activeTramo.isCheap ? 'text-emerald-400' : activeTramo.isExpensive ? 'text-rose-400' : 'text-amber-400'}`}>
                                    {activeItem.price > stats.avg ? '+' : ''}
                                    {formatPct(((activeItem.price - stats.avg) / stats.avg) * 100)}%
                                </p>
                            </div>
                            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1 group/item hover:border-[#2DD4BF]/50 transition-colors">
                                <p className="text-[11px] font-black text-slate-300 uppercase tracking-wider">Impacto Factura</p>
                                <p className="text-2xl font-black text-white">
                                    {activeTramo.isCheap ? 'Ahorro' : activeTramo.isExpensive ? 'Elevado' : 'Normal'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="premium-card p-6 bg-emerald-500 text-slate-900 rounded-[2rem] flex items-center gap-6 shadow-xl shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-default">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/30">
                        <TrendingDown size={28} />
                    </div>
                    <div className="space-y-0.5">
                        <h2 className="font-black uppercase tracking-tighter leading-none opacity-80">Meta-Ahorro</h2>
                        <p className="text-xl font-900 leading-tight">Gasta un {savingsPercentage}% menos</p>
                        <p className="text-[11px] font-bold opacity-60 uppercase">Diferencia entre Máximo y Mínimo</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
