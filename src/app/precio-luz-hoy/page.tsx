import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { AlertCircle } from "lucide-react";
import { Metadata } from "next";
import { getElectricityPrices } from "@/lib/energy-prices";
import PrecioLuzHoyClient from "./PrecioLuzHoyClient";
import JsonLd, { getBreadcrumbSchema, getFaqSchema } from "@/components/seo/JsonLd";
import FaqSection from "@/components/seo/FaqSection";
import { PRECIO_LUZ_HOY_FAQS } from "@/lib/faqContent";

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const prices = await getElectricityPrices();
    const currentPrice = prices?.current.toFixed(3) || "---";
    const todayStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    
    return {
        title: `Precio Luz Hoy: Horas Baratas y Caras`,
        description: `Consulta el precio del kWh hora a hora hoy, ${todayStr}, en España. Identifica las horas más baratas del PVPC y programa tus electrodomésticos para ahorrar en tu factura de luz. Precio ahora: ${currentPrice} €/kWh.`,
        openGraph: {
            title: `Precio de la Luz Hoy en España, ${todayStr}: Horas Baratas y Caras`,
            description: `Consulta el precio del kWh para hoy ${todayStr}. Identifica las horas más baratas y ahorra en tu factura. Precio ahora: ${currentPrice} €/kWh.`,
            url: "https://www.tumejortarifaluz.es/precio-luz-hoy",
            siteName: "TuMejorTarifaLuz",
            locale: "es_ES",
            type: "website",
        },
        alternates: {
            canonical: "https://www.tumejortarifaluz.es/precio-luz-hoy"
        }
    };
}

export default async function PrecioLuzHoyPage() {
    const pricesData = await getElectricityPrices();

    if (!pricesData) {
        return (
            <>
                <Navbar />
                <main className="min-h-screen bg-slate-50 dark:bg-background pt-32 pb-24 flex items-center justify-center">
                    <div className="max-w-md mx-auto text-center px-6 space-y-6">
                        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mx-auto">
                            <AlertCircle size={28} />
                        </div>
                        <h1 className="text-2xl font-900 text-text-primary">No hemos podido cargar el precio de la luz</h1>
                        <p className="text-sm text-text-secondary leading-relaxed">
                            La fuente oficial de precios (ESIOS/OMIE) no ha respondido. Es temporal: vuelve a intentarlo en unos minutos.
                        </p>
                        <a
                            href="/precio-luz-hoy"
                            className="inline-flex items-center justify-center px-6 py-3 bg-primary text-white font-black text-[11px] uppercase tracking-widest rounded-2xl shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
                        >
                            Reintentar
                        </a>
                    </div>
                </main>
                <Footer />
            </>
        );
    }

    const pricesArray = (pricesData.allHours || []).map((p) => ({
        hour: `${String(p.hour).padStart(2, '0')}:00 – ${String(p.hour + 1).padStart(2, '0')}:00`,
        price: p.value,
        isCheap: p.value < pricesData.average,
        hourNum: p.hour
    }));

    const currentHourStr = pricesData.time.split(":")[0];
    const initialHour = parseInt(currentHourStr) || new Date().getHours();

    const breadcrumbSchema = getBreadcrumbSchema([
        { name: "Inicio", item: "/" },
        { name: "Precio de la luz hoy", item: "/precio-luz-hoy" }
    ]);

    const datasetSchema = {
        "@context": "https://schema.org",
        "@type": "Dataset",
        "name": "Precio de la luz hoy en España (PVPC/OMIE)",
        "description": "Precios horarios del mercado eléctrico mayorista español actualizados diariamente",
        "url": "https://www.tumejortarifaluz.es/precio-luz-hoy",
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "provider": {
            "@type": "Organization",
            "name": "TuMejorTarifaLuz",
            "url": "https://www.tumejortarifaluz.es"
        },
        "creator": {
            "@type": "Organization",
            "name": "Red Eléctrica de España (ESIOS)",
            "url": "https://www.esios.ree.es"
        },
        "isBasedOn": "https://www.esios.ree.es",
        "temporalCoverage": new Date().toISOString().split('T')[0],
        "variableMeasured": "Precio de la energía eléctrica (€/kWh)"
    };

    return (
        <>
            <Navbar />
            <JsonLd data={breadcrumbSchema} />
            <JsonLd data={datasetSchema} />
            <JsonLd data={getFaqSchema(PRECIO_LUZ_HOY_FAQS)} />
            <PrecioLuzHoyClient
                data={{...pricesData, pricesArray}}
                initialHour={initialHour}
            />
            <FaqSection
                faqs={PRECIO_LUZ_HOY_FAQS}
                subtitle="Cómo funciona el PVPC y cuándo conviene consumir."
            />
            <Footer />
        </>
    );
}
