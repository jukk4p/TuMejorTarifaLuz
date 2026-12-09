"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export default function AdminLogin() {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-[#f8faf9] dark:bg-[#0f1411] flex flex-col items-center justify-center p-4 relative overflow-hidden">
            {/* Background patterns */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl"></div>
                <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] dark:opacity-[0.05]" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, var(--primary) 1px, transparent 0)`, backgroundSize: '40px 40px' }}></div>
            </div>

            {/* Back to Landing */}
            <Link 
                href="/" 
                className="fixed top-6 left-6 md:top-10 md:left-10 z-50 flex items-center gap-2 px-4 py-2 bg-surface backdrop-blur-md rounded-full border border-border text-text-secondary text-[10px] font-bold uppercase tracking-widest hover:text-primary transition-all hover:-translate-x-1 shadow-sm"
            >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a la web
            </Link>

            <div className="relative z-10 w-full max-w-[450px] flex flex-col items-center">
                {/* Logo Header */}
                <div className="mb-10 text-center space-y-6">
                    <Link href="/" className="inline-flex flex-col items-center group">
                        <div className="w-16 h-16 bg-surface rounded-[2rem] flex items-center justify-center border border-border shadow-xl group-hover:scale-110 transition-transform duration-500 overflow-hidden p-3">
                            <Image 
                                src="/Logo.png" 
                                alt="TuMejorTarifaLuz" 
                                width={64} 
                                height={64} 
                                className="object-contain"
                            />
                        </div>
                        <div className="mt-6 space-y-2">
                            <h1 className="text-3xl font-black tracking-tighter text-text-primary uppercase">
                                TuMejorTarifa<span className="text-primary">Luz</span>
                            </h1>
                            <div className="flex items-center justify-center gap-2">
                                <span className="h-px w-8 bg-slate-200 dark:bg-slate-800"></span>
                                <p className="text-[10px] font-bold text-text-muted uppercase tracking-[0.3em]">Gestión Central</p>
                                <span className="h-px w-8 bg-slate-200 dark:bg-slate-800"></span>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Login Card */}
                <div className="w-full bg-surface rounded-[2.5rem] p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-border">
                    <div className="mb-8">
                        <h2 className="text-xl font-extrabold text-text-primary mb-2">Acceso Administrador</h2>
                        <p className="text-sm text-text-secondary font-medium">Introduce tus credenciales para continuar.</p>
                    </div>

                    <AdminLoginForm onSuccess={() => router.push("/admin/dashboard")} submitLabel="Iniciar Sesión" />
                </div>

                {/* Footer Info */}
                <div className="mt-12 text-center space-y-6">
                    <div className="flex items-center gap-3 px-6 py-4 bg-slate-500/5 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl max-w-[400px] backdrop-blur-sm shadow-sm transition-all hover:bg-slate-500/10 dark:hover:bg-white/10">
                        <div className="shrink-0 w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                            <ShieldAlert className="w-4 h-4" />
                        </div>
                        <p className="text-[10px] text-text-muted leading-snug font-bold uppercase tracking-wider text-left">
                            <span className="text-red-500">Uso restringido:</span> Acceso exclusivo para administradores autorizados. El acceso no autorizado será monitoreado y reportado.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
