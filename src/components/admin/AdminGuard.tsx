"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Lock } from "lucide-react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

const AdminUserContext = createContext<User | null>(null);
export const useAdminUser = () => useContext(AdminUserContext);

export default function AdminGuard({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                // Check if user is in roles_admin
                const adminDoc = await getDoc(doc(db, "roles_admin", currentUser.uid));
                if (adminDoc.exists()) {
                    setUser(currentUser);
                    setIsAdmin(true);
                } else {
                    setUser(null);
                    setIsAdmin(false);
                    setError("Acceso denegado: No tienes permisos de administrador.");
                    await signOut(auth);
                }
            } else {
                setUser(null);
                setIsAdmin(false);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F13]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user || !isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-surface p-4">
                <div className="premium-card max-w-md w-full p-8 bg-surface-2 shadow-2xl space-y-8">
                    <div className="text-center space-y-2">
                        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto text-primary mb-4">
                            <Lock className="w-8 h-8 font-bold" />
                        </div>
                        <h1 className="text-2xl font-extrabold dark:text-white uppercase transition-colors">Acceso Administrador</h1>
                        <p className="text-sm text-text-secondary font-medium">Introduce tus credenciales para continuar.</p>
                    </div>

                    <AdminLoginForm submitLabel="Entrar al Panel" externalError={error} />
                </div>
            </div>
        );
    }

    return <AdminUserContext.Provider value={user}>{children}</AdminUserContext.Provider>;
}
