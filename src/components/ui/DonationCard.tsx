"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudUpload } from "lucide-react";
import SupportSection from "@/components/ui/SupportSection";

export default function DonationCard() {
  const [hasResult, setHasResult] = useState(false);

  useEffect(() => {
    setHasResult(!!localStorage.getItem("tmtl_last_comparison"));
  }, []);

  return (
    <div
      className="border rounded-[2rem] overflow-hidden flex flex-col shadow-sm"
      style={{ background: 'var(--color-section-muted)', borderColor: 'var(--color-border)' }}
    >
      {hasResult ? (
        <>
          <div className="px-6 md:px-8 pt-6 pb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div className="space-y-1 text-center sm:text-left">
              <p className="text-[11px] font-black uppercase tracking-[0.15em]" style={{ color: 'var(--color-text-muted)' }}>Apoya el proyecto</p>
              <p className="text-lg font-900" style={{ color: 'var(--color-text-heading)' }}>Si te ha ahorrado dinero, devuelve un poco</p>
            </div>
          </div>
          <div className="p-6">
            <SupportSection />
          </div>
          <div
            className="px-6 py-3 border-t flex justify-center text-center"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.05em]" style={{ color: 'var(--color-text-muted)' }}>
              Pago seguro · Sin suscripción · Gracias por apoyar
            </p>
          </div>
        </>
      ) : (
        <div className="px-6 md:px-8 py-8 flex flex-col items-center text-center gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-black uppercase tracking-[0.15em]" style={{ color: 'var(--color-text-muted)' }}>Antes de nada</p>
            <p className="text-lg font-900" style={{ color: 'var(--color-text-heading)' }}>Compruébalo tú mismo, gratis y en 30 segundos</p>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
            Si el comparador te ahorra dinero, luego podrás invitarnos a un café.
          </p>
          <Link
            href="/comparador?mode=upload"
            className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-primary text-white font-body font-900 rounded-2xl shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
          >
            <CloudUpload size={18} />
            Subir mi factura y ahorrar
          </Link>
        </div>
      )}
    </div>
  );
}
