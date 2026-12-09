"use client";

import { PhoneOff, CreditCard, Lock } from "lucide-react";

export default function FundadorAnimado() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-6 pt-12 border-t border-border">
      <div className="flex items-center gap-3 text-left">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-surface-2 flex items-center justify-center">
          <PhoneOff className="text-primary w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-text-heading">Sin Llamadas</p>
          <p className="text-xs text-slate-500 mt-0.5">Nunca te pediremos tu teléfono</p>
        </div>
      </div>
      <div className="flex items-center gap-3 text-left">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-surface-2 flex items-center justify-center">
          <CreditCard className="text-primary w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-text-heading">Sin Comisiones</p>
          <p className="text-xs text-slate-500 mt-0.5">100% gratuito para el usuario</p>
        </div>
      </div>
      <div className="flex items-center gap-3 text-left">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-surface-2 flex items-center justify-center">
          <Lock className="text-primary w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-text-heading">Privacidad Total</p>
          <p className="text-xs text-slate-500 mt-0.5">Tus datos nunca serán vendidos</p>
        </div>
      </div>
    </div>
  );
}
