"use client";

import { useState } from "react";
import Link from "next/link";
import { User, Lock, Eye, EyeOff, Check, Loader2, ArrowRight, ShieldAlert } from "lucide-react";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";

interface AdminLoginFormProps {
    onSuccess?: () => void;
    submitLabel?: string;
    externalError?: string;
}

export default function AdminLoginForm({ onSuccess, submitLabel = "Iniciar Sesión", externalError }: AdminLoginFormProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        try {
            await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
            await signInWithEmailAndPassword(auth, email, password);
            onSuccess?.();
        } catch (err: any) {
            console.error("Admin login error:", err);
            setError("Error: credenciales inválidas o falta de permisos.");
            setIsLoading(false);
        }
    };

    return (
        <form className="space-y-6" onSubmit={handleLogin}>
            <div className="space-y-2">
                <label className="text-xs font-extrabold text-text-muted uppercase tracking-wider ml-1">Usuario o Email</label>
                <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nombre@empresa.com"
                        className="w-full bg-surface-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:bg-white dark:focus:bg-slate-700 transition-all outline-none"
                        required
                        autoComplete="username"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-xs font-extrabold text-text-muted uppercase tracking-wider ml-1">Contraseña</label>
                <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-surface-2 border-transparent rounded-2xl pl-12 pr-12 py-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:bg-white dark:focus:bg-slate-700 transition-all outline-none"
                        required
                        autoComplete="current-password"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {(error || externalError) && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    {error || externalError}
                </div>
            )}

            <div className="flex items-center justify-between text-xs pt-2">
                <label className="flex items-center gap-2 cursor-pointer group">
                    <div className={`w-5 h-5 rounded-md border-2 ${rememberMe ? 'bg-primary border-primary' : 'border-border'} group-hover:border-primary transition-colors flex items-center justify-center`}>
                        <input
                            type="checkbox"
                            className="hidden"
                            checked={rememberMe}
                            onChange={() => setRememberMe(!rememberMe)}
                        />
                        {rememberMe && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span className="font-bold text-text-secondary">Recordarme</span>
                </label>
                <Link href="#" className="font-bold text-accent hover:underline">¿Olvidaste tu contraseña?</Link>
            </div>

            <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-accent hover:bg-accent/90 dark:bg-accent dark:hover:bg-accent/90 text-white font-extrabold py-5 rounded-2xl shadow-xl shadow-success/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70"
            >
                {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <>
                        {submitLabel}
                        <ArrowRight className="w-5 h-5" />
                    </>
                )}
            </button>
        </form>
    );
}
