"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { Notification, NotificationType, deleteNotification, notifySystemUpdate } from "@/lib/notifications";
import {
    Trash2,
    Bell,
    Zap,
    ShieldAlert,
    Info,
    Megaphone,
    ChevronLeft,
    Search,
    RefreshCw,
    Plus,
    X
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/providers/ToastProvider";

const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    }).format(date);
};

const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(date) + 'h';
};

export default function NotificationsManagementPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [typeFilter, setTypeFilter] = useState<NotificationType | null>(null);
    const [showComposeModal, setShowComposeModal] = useState(false);
    const [composeTitle, setComposeTitle] = useState("");
    const [composeMessage, setComposeMessage] = useState("");
    const router = useRouter();
    const { showToast } = useToast();

    useEffect(() => {
        const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const notifs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Notification));
            setNotifications(notifs);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleDelete = async (id: string) => {
        if (confirm("¿Estás seguro de que deseas eliminar esta notificación?")) {
            try {
                await deleteNotification(id);
            } catch (error) {
                showToast("Error al eliminar la notificación", "error");
            }
        }
    };

    const handleCreateGlobal = async () => {
        if (!composeTitle.trim() || !composeMessage.trim()) return;
        setIsCreating(true);
        try {
            await notifySystemUpdate(composeTitle.trim(), composeMessage.trim());
            showToast("Notificación global enviada", "success");
            setShowComposeModal(false);
            setComposeTitle("");
            setComposeMessage("");
        } catch (error) {
            showToast("Error al enviar la notificación", "error");
        } finally {
            setIsCreating(false);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'tariff_update': return <Zap className="text-warning" size={18} />;
            case 'system_update': return <ShieldAlert className="text-primary" size={18} />;
            case 'price_drop': return <Zap className="text-emerald-500" size={18} />;
            case 'new_tariff': return <Megaphone className="text-blue-500" size={18} />;
            default: return <Bell className="text-slate-400" size={18} />;
        }
    };

    const filteredNotifications = notifications.filter(n => {
        const matchesSearch = n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.message.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = !typeFilter || n.type === typeFilter;
        return matchesSearch && matchesType;
    });

    const quickFilters: { label: string; type: NotificationType; className: string }[] = [
        { label: "SISTEMA", type: "system_update", className: "bg-primary/10 text-primary" },
        { label: "TARIFAS", type: "tariff_update", className: "bg-warning/10 text-warning" },
        { label: "OFERTAS", type: "price_drop", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
    ];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start sm:items-center gap-4">
                    <button 
                        onClick={() => router.back()}
                        className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center hover:bg-slate-50 transition-colors shrink-0"
                    >
                        <ChevronLeft size={20} className="text-text-secondary" />
                    </button>
                    <div className="space-y-1">
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight dark:text-white uppercase">Gestión de Notificaciones</h1>
                        <p className="text-text-secondary font-medium text-xs sm:text-sm">Administra los avisos y comunicaciones directas con los usuarios.</p>
                    </div>
                </div>
                <button
                    onClick={() => setShowComposeModal(true)}
                    disabled={isCreating}
                    className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-900 uppercase tracking-widest shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 w-full md:w-auto"
                >
                    <Plus size={16} />
                    Nueva Notificación Global
                </button>
            </div>

            {/* Stats & Tools */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-1 premium-card p-6 space-y-4">
                    <div className="space-y-1">
                        <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Total Enviadas</p>
                        <p className="text-4xl font-extrabold text-text-primary">{loading ? "—" : notifications.length}</p>
                    </div>
                    <div className="h-px bg-surface-2"></div>
                    <div className="space-y-2">
                        <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Filtros Rápidos</p>
                        <div className="flex flex-wrap gap-2">
                            {quickFilters.map(f => (
                                <button
                                    key={f.type}
                                    onClick={() => setTypeFilter(typeFilter === f.type ? null : f.type)}
                                    className={`px-3 py-1 text-[11px] font-black rounded-full uppercase transition-all ${typeFilter === f.type ? `${f.className} ring-2 ring-current` : `${f.className} opacity-60 hover:opacity-100`}`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-3 premium-card p-6 flex flex-col justify-center">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Buscar en el historial de notificaciones..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-surface-2 border border-border h-14 pl-12 pr-4 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                        />
                    </div>
                </div>
            </div>

            {/* Notifications List */}
            <div className="premium-card overflow-hidden">
                <div className="px-8 py-5 border-b border-border bg-surface-2">
                    <h3 className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-[0.2em]">Historial Cronológico</h3>
                </div>

                {loading ? (
                    <div className="p-20 flex flex-col items-center justify-center gap-4">
                        <RefreshCw className="text-primary animate-spin" size={32} />
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Cargando base de datos...</p>
                    </div>
                ) : filteredNotifications.length === 0 ? (
                    <div className="p-20 flex flex-col items-center justify-center text-center gap-4">
                        <Bell className="text-slate-200 dark:text-slate-800" size={64} />
                        <div className="space-y-1">
                            <h4 className="font-extrabold dark:text-white">Sin notificaciones activas</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xs">No se encontraron avisos que coincidan con tu búsqueda o aún no has enviado ninguno.</p>
                        </div>
                    </div>
                ) : (
                    <>
                    {/* Mobile card list (<md): the data table below is unusable at phone widths */}
                    <div className="md:hidden divide-y divide-slate-50 dark:divide-slate-800">
                        {filteredNotifications.map((notif) => (
                            <div key={notif.id} className="p-4 flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shadow-sm shrink-0">
                                    {getIcon(notif.type)}
                                </div>
                                <div className="flex-1 min-w-0 space-y-1">
                                    <p className="text-sm font-black dark:text-white truncate">{notif.title}</p>
                                    <p className="text-xs text-text-secondary line-clamp-2 font-medium whitespace-pre-line">{notif.message}</p>
                                    <div className="flex items-center gap-2 flex-wrap pt-1">
                                        <span className="text-[11px] font-black px-1.5 py-0.5 bg-surface-2 text-slate-600 dark:text-slate-400 rounded uppercase">{notif.type.replace('_', ' ')}</span>
                                        <span className={`text-[11px] font-black px-2 py-0.5 rounded-lg border ${
                                            notif.isGlobal
                                            ? "bg-primary/5 text-primary border-primary/20"
                                            : "bg-slate-100 text-slate-600 dark:text-slate-400 border-slate-200"
                                        }`}>
                                            {notif.isGlobal ? "🌐 GLOBAL" : "👤 PERSONAL"}
                                        </span>
                                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                                            {notif.createdAt?.seconds ? `${formatDate(new Date(notif.createdAt.seconds * 1000))} · ${formatTime(new Date(notif.createdAt.seconds * 1000))}` : "Pendiente"}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => notif.id && handleDelete(notif.id)}
                                    className="p-2 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all shrink-0"
                                    title="Eliminar Notificación"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest border-b border-border">
                                <tr>
                                    <th className="px-8 py-4">Aviso</th>
                                    <th className="px-8 py-4">Mensaje</th>
                                    <th className="px-8 py-4">Fecha</th>
                                    <th className="px-8 py-4">Alcance</th>
                                    <th className="px-8 py-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                {filteredNotifications.map((notif) => (
                                    <tr key={notif.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shadow-sm">
                                                    {getIcon(notif.type)}
                                                </div>
                                                <div className="space-y-0.5">
                                                    <p className="text-sm font-black dark:text-white truncate max-w-[150px]">{notif.title}</p>
                                                    <span className="text-[11px] font-black px-1.5 py-0.5 bg-surface-2 text-slate-600 dark:text-slate-400 rounded uppercase">{notif.type.replace('_', ' ')}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <p className="text-xs text-text-secondary line-clamp-2 max-w-sm font-medium whitespace-pre-line">
                                                {notif.message}
                                            </p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold dark:text-slate-200">
                                                    {notif.createdAt?.seconds ? formatDate(new Date(notif.createdAt.seconds * 1000)) : "Pendiente"}
                                                </span>
                                                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                                                    {notif.createdAt?.seconds ? formatTime(new Date(notif.createdAt.seconds * 1000)) : ""}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`text-[11px] font-black px-2 py-1 rounded-lg border ${
                                                notif.isGlobal
                                                ? "bg-primary/5 text-primary border-primary/20"
                                                : "bg-slate-100 text-slate-600 dark:text-slate-400 border-slate-200"
                                            }`}>
                                                {notif.isGlobal ? "🌐 GLOBAL" : "👤 PERSONAL"}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <button 
                                                onClick={() => notif.id && handleDelete(notif.id)}
                                                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all opacity-100 md:opacity-0 group-hover:opacity-100 ml-auto"
                                                title="Eliminar Notificación"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
            </div>

            <p className="text-center text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest pt-4">
                Tip: Las notificaciones eliminadas desaparecen instantáneamente de las campanas de los usuarios.
            </p>

            {/* Compose global notice modal (F4) — replaces the previous window.prompt() flow */}
            {showComposeModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => !isCreating && setShowComposeModal(false)} />
                    <div className="relative bg-surface rounded-[2rem] shadow-2xl border border-border w-full max-w-lg p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary rounded-2xl text-white shadow-lg shadow-primary/20">
                                    <Megaphone className="w-6 h-6" />
                                </div>
                                <h3 className="font-black text-lg dark:text-white uppercase">Nueva Notificación Global</h3>
                            </div>
                            <button onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-text-primary transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">Título</label>
                                <input
                                    type="text"
                                    value={composeTitle}
                                    onChange={(e) => setComposeTitle(e.target.value)}
                                    placeholder="Ej: Nuevas Tarifas Disponibles"
                                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-primary/50 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">Mensaje</label>
                                <textarea
                                    value={composeMessage}
                                    onChange={(e) => setComposeMessage(e.target.value)}
                                    placeholder="Ej: Hemos añadido 10 nuevas tarifas al comparador."
                                    rows={4}
                                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-primary/50 resize-none dark:text-white"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowComposeModal(false)}
                                disabled={isCreating}
                                className="flex-1 py-3 rounded-2xl border border-border font-bold text-sm text-text-secondary hover:bg-surface-2 transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleCreateGlobal}
                                disabled={isCreating || !composeTitle.trim() || !composeMessage.trim()}
                                className="flex-1 py-3 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-sm uppercase tracking-widest transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isCreating ? <RefreshCw className="animate-spin w-4 h-4" /> : null}
                                Enviar a todos
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
