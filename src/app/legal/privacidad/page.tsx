import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
    title: "Política de Privacidad",
    description: "Cómo tratamos tus datos en TuMejorTarifaLuz: qué información recogemos al analizar tu factura de luz, cómo la usamos y tus derechos según el RGPD.",
    alternates: {
        canonical: "https://www.tumejortarifaluz.es/legal/privacidad"
    }
};

export default function Privacidad() {
    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-background pt-6 sm:pt-8 pb-14 sm:pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="premium-card p-6 sm:p-10 md:p-16 bg-surface shadow-xl border border-border space-y-12">
                        <div className="text-center space-y-4">
                            <h1 className="text-3xl sm:text-4xl font-800 text-text-primary tracking-tight">Política de Privacidad</h1>
                            <p className="text-text-muted uppercase tracking-wider text-xs font-bold">Última actualización: Marzo 2026</p>
                        </div>

                        <nav aria-label="Índice de secciones" className="max-w-[70ch] mx-auto p-6 bg-surface-2/50 border border-border rounded-2xl">
                            <p className="text-xs font-black text-text-muted uppercase tracking-widest mb-3">Índice</p>
                            <ol className="space-y-2 text-sm">
                                <li><a href="#tratamiento" className="text-primary hover:underline">1. Tratamiento de Datos Personales</a></li>
                                <li><a href="#finalidad" className="text-primary hover:underline">2. Finalidad del Tratamiento e IA</a></li>
                                <li><a href="#conservacion" className="text-primary hover:underline">3. Conservación y Almacenamiento</a></li>
                                <li><a href="#derechos" className="text-primary hover:underline">4. Derechos de los Usuarios</a></li>
                                <li><a href="#seguridad" className="text-primary hover:underline">5. Seguridad de la Información</a></li>
                            </ol>
                        </nav>

                        <div className="prose prose-slate dark:prose-invert max-w-[70ch] mx-auto">
                            <h2 id="tratamiento" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">1. Tratamiento de Datos Personales</h2>
                            <p className="mb-8">
                                En TuMejorTarifaLuz nos tomamos muy en serio tu privacidad. Los datos recogidos a través de nuestro comparador (consumos, potencias y datos de factura) se utilizan exclusivamente para realizar el análisis comparativo solicitado y mostrarte las mejores opciones de ahorro.
                            </p>

                            <h2 id="finalidad" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">2. Finalidad del Tratamiento e Inteligencia Artificial</h2>
                            <p className="mb-4">
                                La finalidad principal es proporcionarte una comparativa precisa de tarifas eléctricas. Para ello, utilizamos tecnologías de <strong>Inteligencia Artificial (Google Gemini API)</strong> que analizan automáticamente tu factura para extraer consumos y potencias de forma eficiente.
                            </p>
                            <p className="mb-8">
                                Al subir tu factura, consientes expresamente este procesamiento automatizado necesario para la prestación del servicio.
                            </p>

                            <h2 id="conservacion" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">3. Conservación y Almacenamiento</h2>
                            <p className="mb-4">
                                Las facturas subidas se procesan para permitirte consultar tu historial de ahorros. Estos archivos se almacenan de forma segura en servidores protegidos bajo estrictos protocolos de seguridad, pero el usuario mantiene el control total sobre ellos en todo momento.
                            </p>
                            <p className="mb-4 text-primary font-medium italic">
                                Puedes eliminar tus facturas cuando desees desde tu <strong>Perfil &gt; Facturas</strong>. Al eliminarlas desde tu panel personal, el archivo se borra permanentemente tanto de tu cuenta como de nuestro almacenamiento en la nube.
                            </p>
                            <p className="mb-8">
                                Es importante destacar que TuMejorTarifaLuz no "colecciona" tus documentos; solo conservamos el análisis técnico (consumos y potencias) necesario para el funcionamiento del comparador mientras tú decidas mantener los datos en tu cuenta.
                            </p>

                            <h2 id="derechos" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">4. Derechos de los Usuarios</h2>
                            <p className="mb-8">
                                De acuerdo con el RGPD, tienes derecho de acceso, rectificación, supresión, limitación del tratamiento, portabilidad y oposición. Puedes ejercer estos derechos enviando un correo a <a href="mailto:contacto@tumejortarifaluz.es" className="text-primary font-semibold hover:underline">contacto@tumejortarifaluz.es</a> adjuntando una copia de tu documento de identidad.
                            </p>

                            <h2 id="seguridad" className="text-xl font-bold mb-4 leading-snug scroll-mt-32">5. Seguridad de la Información</h2>
                            <p className="mb-8">
                                Aplicamos medidas técnicas de última generación, incluyendo cifrado SSL en todas las comunicaciones y almacenamiento en servidores seguros ubicados en la Unión Europea, para garantizar que tu información esté protegida en todo momento.
                            </p>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
