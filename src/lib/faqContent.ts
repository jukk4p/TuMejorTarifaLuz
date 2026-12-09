import { TARIFF_DATABASE, compareAllTariffs, type CalculationInput } from './tariffs';

export interface FaqItem {
    q: string;
    a: string;
}

// Perfil de consumo de referencia (hogar medio en España: ~300 kWh/mes, 4,6 kW
// contratados) usado solo para poder comparar en una única cifra mensual
// tarifas con estructuras de precio distintas (potencia + energía por tramos).
const AVERAGE_HOUSEHOLD_INPUT: CalculationInput = {
    days: 30,
    power_p1: 4.6,
    power_p2: 4.6,
    energy_p1: 90,
    energy_p2: 120,
    energy_p3: 90,
};

// Excluye PVPC: su precio varía cada hora, no es una cifra mensual fija comparable.
const MARKET_TARIFFS = TARIFF_DATABASE.filter(t => t.company !== 'Comercializadoras de Referencia');

function cheapestOf(companyName: string) {
    const companyTariffs = MARKET_TARIFFS.filter(t => t.company === companyName);
    return companyTariffs.length > 0 ? compareAllTariffs(companyTariffs, AVERAGE_HOUSEHOLD_INPUT)[0] : undefined;
}

const cheapestOverall = compareAllTariffs(MARKET_TARIFFS, AVERAGE_HOUSEHOLD_INPUT)[0];

// Preguntas calculadas en build time a partir de data.json (nunca texto fijo),
// para que respondan siempre con el precio vigente y nunca queden desfasadas.
const CHEAPEST_COMPANY_FAQ: FaqItem = {
    q: "¿Cuál es la compañía de luz más barata ahora mismo?",
    a: `Para un hogar con consumo medio (unos 300 kWh/mes y 4,6 kW contratados), la tarifa más económica de nuestro catálogo es "${cheapestOverall.tariff.name}" de ${cheapestOverall.tariff.company}, con una factura estimada de ${cheapestOverall.total.toFixed(2)} €/mes. El resultado exacto depende de tu consumo real: compáralo con tus datos en el comparador.`
};

const IBERDROLA_VS_ENDESA_FAQ: FaqItem | null = (() => {
    const iberdrola = cheapestOf('Iberdrola');
    const endesa = cheapestOf('Endesa');
    if (!iberdrola || !endesa) return null;
    const [cheaper, other] = iberdrola.total <= endesa.total ? [iberdrola, endesa] : [endesa, iberdrola];
    return {
        q: "¿Qué es más barato, Iberdrola o Endesa?",
        a: `Para un consumo de referencia (300 kWh/mes, 4,6 kW contratados), ${cheaper.tariff.company} sale más barata: su tarifa "${cheaper.tariff.name}" cuesta unos ${cheaper.total.toFixed(2)} €/mes frente a los ${other.total.toFixed(2)} € de la mejor tarifa de ${other.tariff.company}. La diferencia real depende de tu potencia y consumo — compara tu caso concreto en el comparador.`
    };
})();

// Perfil de hogar de 2 personas (~250 kWh/mes, 4,4 kW contratados).
const TWO_PERSON_HOUSEHOLD_INPUT: CalculationInput = {
    days: 30,
    power_p1: 4.4,
    power_p2: 4.4,
    energy_p1: 70,
    energy_p2: 100,
    energy_p3: 80,
};

const twoPersonResults = compareAllTariffs(MARKET_TARIFFS, TWO_PERSON_HOUSEHOLD_INPUT);
const twoPersonCheapest = twoPersonResults[0];
const twoPersonMostExpensive = twoPersonResults[twoPersonResults.length - 1];
const twoPersonAverage = twoPersonResults.reduce((sum, r) => sum + r.total, 0) / twoPersonResults.length;

const AVERAGE_BILL_TWO_PEOPLE_FAQ: FaqItem = {
    q: "¿Cuál es el gasto medio de luz al mes para 2 personas?",
    a: `Para un hogar de 2 personas (unos 250 kWh/mes y 4,4 kW contratados), la factura mensual en nuestro catálogo va desde ${twoPersonCheapest.total.toFixed(2)} € (tarifa más barata) hasta ${twoPersonMostExpensive.total.toFixed(2)} € (más cara), con una media de ${twoPersonAverage.toFixed(2)} €/mes entre las tarifas de mercado libre. Tu consumo real puede variar bastante esta cifra: compáralo con tus datos en el comparador.`
};

// Fuente primaria verificada manualmente (no solo citada por un tercero) antes de publicarla:
// https://www.ocu.org/organizacion/prensa/notas-de-prensa/2026/encuestasatisfcomgasyluz071026
const OCU_SATISFACTION_FAQ: FaqItem = {
    q: "¿Cuál es la mejor compañía de luz según la OCU?",
    a: "Según la encuesta de satisfacción de la OCU publicada el 7 de octubre de 2026 (realizada entre 2.813 socios y simpatizantes), la cooperativa Som Energía obtiene la mejor puntuación (96 sobre 100), seguida de Octopus e Imagina Energía. Endesa obtiene la peor puntuación del estudio (48 sobre 100), e Iberdrola Clientes, junto con Naturgy, \"apenas superan el aprobado\". Es una encuesta de satisfacción (atención al cliente, incidencias, claridad de la información), no un ranking de precios ni una muestra representativa de todos los clientes."
};

const DYNAMIC_PRICE_FAQS: FaqItem[] = [
    CHEAPEST_COMPANY_FAQ,
    ...(IBERDROLA_VS_ENDESA_FAQ ? [IBERDROLA_VS_ENDESA_FAQ] : []),
    OCU_SATISFACTION_FAQ
];

export const COMPARADOR_FAQS: FaqItem[] = [
    {
        q: "¿Qué pasa con los datos de mi factura cuando la subo?",
        a: "Solo extraemos los datos técnicos necesarios para el cálculo: CUPS, potencia contratada y consumo por periodos. Usamos cifrado SSL/TLS y no almacenamos ni vendemos tu información personal a terceros."
    },
    {
        q: "¿Qué significa la potencia contratada (P1, P2) que me pide el formulario?",
        a: "Es la potencia máxima que puedes demandar en cada periodo (punta y valle), medida en kW. Aparece en tu factura como 'Potencia contratada'. Si no la tienes a mano, puedes subir el PDF y la detectamos automáticamente."
    },
    {
        q: "¿Qué es una tarifa 'Fijo (1 Periodo)' y qué es '3 Periodos'?",
        a: "Fijo (1 Periodo) cobra el mismo precio de energía a cualquier hora del día. 3 Periodos (punta, llano y valle) cobra distinto según la hora, más caro en punta y más barato en valle — conviene si puedes desplazar consumo a la noche o el fin de semana."
    },
    {
        q: "¿Tengo que pagar o registrarme para usar el comparador?",
        a: "No. Es gratuito y no exige registro para ver el resultado. Solo te pedimos datos de contacto si decides que te ayudemos con el cambio de compañía."
    },
    {
        q: "Si encuentro una tarifa mejor, ¿cómo cambio de compañía?",
        a: "Te damos el enlace directo a la web oficial de la comercializadora para que hagas el trámite tú mismo, sin intermediarios ni llamadas comerciales. La decisión de contratar siempre es tuya."
    },
    {
        q: "¿Las tarifas que muestra el comparador están actualizadas?",
        a: "Sí, revisamos y actualizamos más de 25 tarifas diariamente, sincronizando con el mercado mayorista OMIE y las publicaciones oficiales de las comercializadoras."
    },
    ...DYNAMIC_PRICE_FAQS
];

export const TARIFAS_FAQS: FaqItem[] = [
    {
        q: "¿Cómo se diferencian las tarifas 'Fijo', '3 Periodos' y 'PVPC' del catálogo?",
        a: "Fijo cobra un único precio de energía a cualquier hora. 3 Periodos varía el precio según punta, llano o valle. PVPC es la tarifa regulada, indexada a diario al mercado mayorista — solo la ofrecen las comercializadoras de referencia."
    },
    {
        q: "¿Qué significa que una tarifa tenga 'permanencia'?",
        a: "Que si te das de baja antes de cumplir el plazo pactado (normalmente 1 o 2 años), la compañía puede cobrarte una penalización. Lo indicamos en cada tarifa del catálogo para que lo tengas en cuenta antes de contratar."
    },
    {
        q: "¿Cómo sé cuál es la mejor tarifa para mi caso concreto?",
        a: "El catálogo te deja comparar precios y condiciones, pero el resultado exacto depende de tu consumo real por periodos. Para eso está el comparador: sube tu factura o introduce tus datos y te decimos cuánto pagarías con cada tarifa."
    },
    {
        q: "¿Con qué frecuencia se actualizan los precios del catálogo?",
        a: "A diario. Sincronizamos con el mercado mayorista OMIE y con las publicaciones oficiales de las comercializadoras, así que si una compañía cambia una tarifa la verás reflejada en menos de 24 horas."
    },
    {
        q: "¿Puedo comparar varias tarifas entre sí antes de decidir?",
        a: "Sí, selecciona las tarifas que te interesen con el botón de comparar y verás una tabla lado a lado con precios, tipo de periodo y condiciones de permanencia."
    },
    ...DYNAMIC_PRICE_FAQS
];

// Compartido entre ProviderClient.tsx (render visible) y companias/[slug]/page.tsx
// (FAQPage schema), para que el structured data de cada compañía coincida con lo
// que el usuario ve en pantalla.
export const getProviderFaqs = (provider: { name: string; minPrice: number; popularTariffName?: string; hasPermanence?: boolean }): FaqItem[] => [
    {
        q: `¿Qué precio tiene el kWh de ${provider.name}?`,
        a: `Actualmente ${provider.name} ofrece precios desde ${provider.minPrice.toFixed(3)} €/kWh en su tarifa ${provider.popularTariffName || 'destacada'}.`
    },
    {
        q: `¿Tiene permanencia ${provider.name}?`,
        a: provider.hasPermanence
            ? `Sí, algunas tarifas de ${provider.name} pueden tener compromiso de permanencia.`
            : `No, ${provider.name} destaca por no tener compromiso de permanencia en sus contratos de luz.`
    }
];

export const PRECIO_LUZ_HOY_FAQS: FaqItem[] = [
    {
        q: "¿Qué es el PVPC y por qué cambia el precio cada hora?",
        a: "El PVPC (Precio Voluntario para el Pequeño Consumidor) es la tarifa regulada en España. Su precio se fija cada hora según el mercado mayorista eléctrico (OMIE), que varía con la demanda y la generación disponible en cada momento del día."
    },
    {
        q: "¿Cuándo suele ser más barata la luz normalmente?",
        a: "Por lo general, de madrugada y durante el fin de semana, cuando baja la demanda. Con alta generación solar o eólica, también pueden aparecer horas muy baratas a mediodía. Consulta siempre la tabla de hoy, porque varía cada día."
    },
    {
        q: "¿Estos precios aplican a cualquier tarifa o solo al PVPC?",
        a: "Aplican directamente a quienes tienen una tarifa PVPC o una tarifa indexada del mercado libre. Si tienes una tarifa fija, pagas el mismo precio de energía a cualquier hora, así que esta tabla no afecta a tu factura, aunque te sirve para comparar."
    },
    {
        q: "¿Puedo ver el precio de la luz de mañana?",
        a: "Los precios del mercado mayorista para el día siguiente se publican por la tarde (normalmente alrededor de las 20:30h). Actualizamos esta página en cuanto están disponibles."
    },
    {
        q: "¿De dónde salen estos datos y son fiables?",
        a: "Provienen de Red Eléctrica de España (ESIOS) y del mercado mayorista OMIE, las mismas fuentes oficiales que usan las comercializadoras para calcular el PVPC. Los sincronizamos a diario."
    },
    AVERAGE_BILL_TWO_PEOPLE_FAQ
];
