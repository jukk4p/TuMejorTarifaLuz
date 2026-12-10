import { useState, useEffect } from 'react';
import { Tariff } from '@/lib/tariffs';
import tariffsData from '@/lib/data.json';
import { getTariffId } from '@/lib/tariffs';

// Snapshot embebido en el bundle: primer render instantáneo y red de
// seguridad si /api/tariffs falla, para no tumbar el comparador público.
const staticTariffs: Tariff[] = (tariffsData as Tariff[]).map(t => ({
    ...t,
    id: getTariffId(t)
}));

export type TariffsSource = 'checking' | 'live' | 'fallback';

export function useTariffs() {
    const [tariffs, setTariffs] = useState<Tariff[]>(staticTariffs);
    const [loading, setLoading] = useState(true);
    const [source, setSource] = useState<TariffsSource>('checking');

    useEffect(() => {
        let cancelled = false;

        fetch('/api/tariffs')
            .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
            .then((data: { tariffs?: Tariff[] }) => {
                if (!cancelled && Array.isArray(data.tariffs) && data.tariffs.length > 0) {
                    setTariffs(data.tariffs);
                    setSource('live');
                } else if (!cancelled) {
                    setSource('fallback');
                }
            })
            .catch(err => {
                console.error('No se pudieron cargar tarifas en vivo, usando datos locales:', err);
                if (!cancelled) setSource('fallback');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    return { tariffs, loading, source };
}
