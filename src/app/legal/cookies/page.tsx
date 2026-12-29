import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CookieSettingsButton from "./CookieSettingsButton";

export const metadata: Metadata = {
    title: "Política de Cookies",
    description: "Qué cookies utiliza TuMejorTarifaLuz, para qué las usamos y cómo puedes gestionarlas o revocar tu consentimiento en cualquier momento.",
    alternates: {
        canonical: "https://www.tumejortarifaluz.es/legal/cookies"
    }
};

export default function Cookies() {
    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-background pt-6 sm:pt-8 pb-14 sm:pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="premium-card p-6 sm:p-10 md:p-16 bg-surface shadow-xl border border-border space-y-12">
                        <div className="text-center space-y-4">
                            <h1 className="text-3xl sm:text-4xl font-800 text-text-primary tracking-tight">Política de Cookies</h1>
                            <p className="text-text-muted uppercase tracking-wider text-xs font-bold">Última actualización: Marzo 2026</p>
                        </div>

                        <nav aria-label="Índice de secciones" className="max-w-[70ch] mx-auto p-6 bg-surface-2/50 border border-border rounded-2xl">
                            <p className="text-xs font-black text-text-muted uppercase tracking-widest mb-3">Índice</p>
                            <ol className="space-y-2 text-sm">
                                <li><a href="#que-son" className="text-primary hover:underline">1. ¿Qué son las Cookies?</a></li>
                                <li><a href="#que-usamos" className="text-primary hover:underline">2. Cookies que utilizamos</a></li>
                                <li><a href="#gestion" className="text-primary hover:underline">3. Gestión de Cookies</a></li>
                                <li><a href="#consentimiento" className="text-primary hover:underline">4. Consentimiento</a></li>
                            </ol>
                        </nav>

                        <div className="prose prose-slate dark:prose-invert max-w-[70ch] mx-auto">
                            <h2 id="que-son" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">1. ¿Qué son las Cookies?</h2>
                            <p className="mb-8">
                                Las cookies son pequeños archivos de texto que los sitios web almacenan en tu dispositivo para recordar información sobre tu visita, como tus preferencias o el estado de tu sesión.
                            </p>

                            <h2 id="que-usamos" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">2. Cookies que utilizamos</h2>
                            <p className="mb-8">
                                Utilizamos cookies técnicas esenciales para el funcionamiento del comparador y cookies de personalización para recordar tus ajustes de tema (claro/oscuro). También utilizamos cookies analíticas anónimas (Google Analytics) para entender cómo interactúan los usuarios con nuestra web y mejorar nuestro servicio.
                            </p>

                            <h2 id="gestion" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">3. Gestión de Cookies</h2>
                            <p className="mb-4">
                                Puedes configurar tu navegador para bloquear o ser avisado de la presencia de cookies. Ten en cuenta que, si bloqueas determinadas cookies técnicas, algunas funcionalidades de nuestro comparador podrían dejar de funcionar correctamente.
                            </p>
                            <p className="mb-8">
                                También puedes cambiar tu elección sobre cookies de análisis y personalización en cualquier momento desde nuestro propio panel: <CookieSettingsButton />.
                            </p>

                            <h2 id="consentimiento" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">4. Consentimiento</h2>
                            <p className="mb-8">
                                Al navegar por nuestro sitio web y aceptar el banner de cookies, consientes el uso de cookies según lo descrito en esta política. Puedes revocar o modificar tu consentimiento en cualquier momento desde el panel de ajustes enlazado en la sección anterior, o eliminando las cookies almacenadas en tu navegador.
                            </p>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
