import { ChevronDown } from "lucide-react";
import { FadeIn, FadeInStagger } from "@/components/layout/FadeIn";

interface Faq {
    q: string;
    a: string;
}

interface FaqSectionProps {
    faqs: Faq[];
    title?: string;
    subtitle?: string;
    id?: string;
    muted?: boolean;
}

// Mismo marcado visual que la sección FAQ de la home (src/app/page.tsx), para que
// el contenido que ve el usuario coincida con el FAQPage schema inyectado en cada
// página vía getFaqSchema() — si difieren, el structured data queda "huérfano".
export default function FaqSection({
    faqs,
    title = "Preguntas Frecuentes",
    subtitle,
    id = "faq",
    muted = true,
}: FaqSectionProps) {
    return (
        <section
            id={id}
            className="py-10 md:py-12 scroll-mt-32 transition-colors duration-300"
            style={{ background: muted ? 'var(--color-section-muted)' : 'var(--color-section-white)' }}
        >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <FadeIn className="text-center mb-7">
                    <h2 className="font-heading text-3xl font-semibold text-text-primary mb-2">{title}</h2>
                    {subtitle && <p className="text-base text-text-secondary">{subtitle}</p>}
                </FadeIn>
                <FadeInStagger className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                    {faqs.map((faq, i) => (
                        <FadeIn key={i} direction="none">
                            <details
                                className="group overflow-hidden [&_summary::-webkit-details-marker]:hidden rounded-2xl border transition-all duration-300"
                                style={{
                                    background: 'var(--color-section-white)',
                                    borderColor: 'var(--color-border)'
                                }}
                            >
                                <summary className="flex items-center justify-between px-5 py-3.5 cursor-pointer select-none list-none">
                                    <span className="font-heading text-base font-medium" style={{ color: 'var(--color-text-heading)' }}>{faq.q}</span>
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-open:rotate-180 bg-primary/10 text-primary shrink-0 ml-4">
                                        <ChevronDown size={20} />
                                    </div>
                                </summary>
                                <div className="font-body text-sm font-normal px-5 pb-4 leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
                                    {faq.a}
                                </div>
                            </details>
                        </FadeIn>
                    ))}
                </FadeInStagger>
            </div>
        </section>
    );
}
