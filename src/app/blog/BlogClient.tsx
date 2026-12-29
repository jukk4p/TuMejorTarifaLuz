"use client";

import { useState, useMemo } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Link from "next/link";
import Image from "next/image";
import { blogPosts, BlogPost } from "@/lib/blogData";
import JsonLd, { getBreadcrumbSchema, getBlogPostingSchema } from "@/components/seo/JsonLd";
import { Search, PiggyBank, GraduationCap, ArrowLeftRight, Sun, BarChart3, ArrowRight, X, ThermometerSnowflake, CarFront, Check } from "lucide-react";

export default function BlogClient() {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("Todos");

    const categories = [
        { name: "Todos", icon: null },
        { name: "Ahorro", icon: PiggyBank },
        { name: "Educación", icon: GraduationCap },
        { name: "Climatización", icon: ThermometerSnowflake },
        { name: "Movilidad", icon: CarFront },
        { name: "Comparativas", icon: ArrowLeftRight },
        { name: "Solar", icon: Sun },
        { name: "Estrategia", icon: BarChart3 }
    ];

    // Calculate counts for each category
    const categoryCounts = useMemo(() => {
        const counts: Record<string, number> = { "Todos": blogPosts.length };
        blogPosts.forEach(post => {
            counts[post.category] = (counts[post.category] || 0) + 1;
        });
        return counts;
    }, []);

    const filteredPosts = useMemo(() => {
        return blogPosts.filter(post => {
            const matchesCategory = selectedCategory === "Todos" || post.category === selectedCategory;
            const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                 post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [searchQuery, selectedCategory]);

    // Featured post: el más reciente
    const featuredPost = useMemo(() => {
        return [...blogPosts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    }, []);

    // Posts for the grid (excluding featured if search is empty and "Todos" selected)
    const gridPosts = useMemo(() => {
        if (searchQuery || selectedCategory !== "Todos") return filteredPosts;
        return filteredPosts.filter(p => p.id !== featuredPost.id);
    }, [filteredPosts, featuredPost, searchQuery, selectedCategory]);

    return (
        <>
            <Navbar />
            <JsonLd data={getBreadcrumbSchema([
                { name: "Inicio", item: "/" },
                { name: "Blog", item: "/blog" }
            ])} />
            <JsonLd data={getBlogPostingSchema(blogPosts.slice(0, 3))} />
            <main className="min-h-screen bg-background pt-6 sm:pt-8 pb-14 sm:pb-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Breadcrumb */}
                    <nav aria-label="Breadcrumb" className="mb-5">
                        <ol className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-text-muted">
                            <li><Link href="/" className="hover:text-primary transition-colors">Inicio</Link></li>
                            <li className="flex items-center gap-2">
                                <span className="text-[11px]">›</span>
                                <span className="text-text-secondary">Blog</span>
                            </li>
                        </ol>
                    </nav>

                    {/* Header */}
                    <div className="text-center max-w-3xl mx-auto mb-8 px-4">
                        <h1 className="font-heading text-3xl md:text-5xl font-bold text-text-primary mb-3 tracking-tight leading-[1.1]">
                            Blog de <span className="text-primary italic">Ahorro Energético</span>
                        </h1>
                        <p className="text-base text-text-secondary font-medium mb-2.5">
                            Consejos, guías y noticias para que tomes el control de tu factura de luz y descubras cómo optimizar tu consumo.
                        </p>
                        <div className="text-[13px] text-text-muted font-medium">
                            {blogPosts.length} guías publicadas · Actualizado en {new Date(featuredPost.date).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                        </div>
                    </div>

                    {/* Search and Category Navigation (always above content so filtering never jumps) */}
                    <div className="max-w-4xl mx-auto mb-10 space-y-4 relative">
                        <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[360px] bg-primary/5 rounded-full blur-3xl"></div>
                            <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] dark:opacity-[0.05]" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, var(--primary) 1px, transparent 0)`, backgroundSize: '40px 40px' }}></div>
                        </div>
                        {/* Search Bar */}
                        <div className="relative group z-10">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={18} />
                            <input
                                type="text"
                                placeholder="Busca guías de ahorro, tarifas, autoconsumo..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-surface-2 border-2 border-border rounded-2xl py-3.5 pl-12 pr-10 outline-none focus:border-primary/50 focus:shadow-lg focus:shadow-primary/5 transition-all text-sm font-medium dark:text-white"
                            />
                            {searchQuery && (
                                <button 
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            )}
                        </div>

                        {/* Category Navigation */}
                        <div className="flex flex-wrap items-center justify-center gap-2 relative z-10">
                            {categories.map((cat, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setSelectedCategory(cat.name)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all duration-200 border
                                            ${selectedCategory === cat.name
                                                ? "bg-primary text-white border-primary shadow-md shadow-primary/20"
                                                : "bg-surface-2 text-text-secondary border-transparent hover:bg-surface-3"
                                            }`}
                                    >
                                    {cat.icon && <cat.icon size={14} />}
                                    {cat.name} ({categoryCounts[cat.name] || 0})
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Featured Article - Only shown in "Todos" and no search */}
                    {!searchQuery && selectedCategory === "Todos" && (
                        <div className="mb-10">
                            <article className="relative bg-surface rounded-3xl overflow-hidden border border-border shadow-xl group">
                                <div className="flex flex-col lg:flex-row">
                                    <div className="lg:w-[54%] relative aspect-video lg:aspect-auto min-h-[240px]">
                                        <Image
                                            src={featuredPost.image}
                                            alt={featuredPost.imageAlt}
                                            fill
                                            sizes="(max-width: 1024px) 100vw, 54vw"
                                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                                    </div>
                                    <div className="lg:w-[46%] p-6 lg:p-8 flex flex-col justify-center">
                                        <div className="flex items-center gap-3 mb-3.5">
                                            <span className="bg-primary text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                                {featuredPost.category}
                                            </span>
                                            <span className="text-[11px] font-bold text-text-muted uppercase tracking-widest">
                                                {new Date(featuredPost.date).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                                            </span>
                                        </div>
                                        <h2 className="text-2xl lg:text-[26px] font-900 text-text-primary mb-3 leading-tight group-hover:text-primary transition-colors">
                                            <Link href={`/blog/${featuredPost.slug}`}>
                                                {featuredPost.title}
                                            </Link>
                                        </h2>
                                        <p className="text-sm md:text-base text-text-muted mb-5 line-clamp-3 leading-relaxed">
                                            {featuredPost.excerpt}
                                        </p>
                                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-border">
                                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest">
                                                {featuredPost.readTime}
                                            </span>
                                            <Link href={`/blog/${featuredPost.slug}`} className="inline-flex items-center gap-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-primary dark:hover:bg-primary dark:hover:text-white transition-all shadow-lg hover:-translate-y-0.5">
                                                Leer guía completa
                                                <ArrowRight size={16} />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>
                    )}

                    {/* Blog Grid */}
                    {gridPosts.length > 0 ? (
                        <div className={
                            gridPosts.length === 1
                                ? "grid max-w-md mx-auto gap-8"
                                : gridPosts.length === 2
                                    ? "grid md:grid-cols-2 gap-8 max-w-4xl mx-auto"
                                    : "grid md:grid-cols-2 lg:grid-cols-3 gap-8"
                        }>
                            {gridPosts.map((post) => (
                                <article
                                    key={post.id}
                                    className="premium-card group bg-surface overflow-hidden flex flex-col h-full hover:shadow-2xl transition-all duration-300 border border-border rounded-3xl"
                                >
                                    <Link href={`/blog/${post.slug}`} className="relative block aspect-video overflow-hidden">
                                        <Image
                                            src={post.image}
                                            alt={post.imageAlt}
                                            fill
                                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <div className="absolute top-4 left-4">
                                            <span className="bg-primary text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                                {post.category}
                                            </span>
                                        </div>
                                    </Link>
                                    <div className="p-8 flex flex-col flex-grow">
                                        <div className="flex items-center gap-3 font-bold text-[11px] text-text-muted uppercase tracking-wider mb-3">
                                            <span>{new Date(post.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                            <span className="w-1 h-1 bg-text-subtle rounded-full"></span>
                                            <span>{post.readTime}</span>
                                        </div>
                                        <h2 className="text-xl font-bold text-text-primary mb-3 group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                            <Link href={`/blog/${post.slug}`}>
                                                {post.title}
                                            </Link>
                                        </h2>
                                        <p className="text-sm text-text-muted leading-relaxed mb-5 line-clamp-3">
                                            {post.excerpt}
                                        </p>
                                        
                                        {/* Tags */}
                                        {post.tags && (
                                            <div className="flex flex-wrap gap-2 mb-6 items-start">
                                                {post.tags.map((tag: string, idx: number) => (
                                                    <span key={idx} className="bg-surface-2 border border-border text-text-secondary text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-tight">
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        <div className="pt-5 border-t border-border flex items-center justify-between mt-auto">
                                            <Link href={`/blog/${post.slug}`} className="text-[11px] font-black text-primary border-b-2 border-primary/20 hover:border-primary uppercase tracking-widest flex items-center gap-2 group/btn transition-all">
                                                Leer más
                                                <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-surface-2/50 rounded-[2rem] p-16 text-center border-2 border-dashed border-border">
                            <div className="w-20 h-20 bg-surface-2 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Search className="text-slate-400" size={32} />
                            </div>
                            <h2 className="text-xl font-800 text-text-primary mb-2">No se encontraron guías</h2>
                            <p className="text-text-secondary">Intenta con otros términos o cambia la categoría.</p>
                            <button 
                                onClick={() => { setSearchQuery(""); setSelectedCategory("Todos"); }}
                                className="mt-8 text-primary font-bold text-sm uppercase tracking-widest hover:underline"
                            >
                                Limpiar filtros
                            </button>
                        </div>
                    )}

                    {/* Bottom CTA */}
                    <div className="mt-12 md:mt-16 p-6 md:p-8 lg:px-10 lg:py-8 rounded-3xl bg-primary/5 dark:bg-slate-800/30 border border-primary/15 dark:border-slate-700 relative overflow-hidden">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
                            <div className="space-y-2.5 text-center lg:text-left max-w-2xl">
                                <h2 className="font-heading text-2xl md:text-3xl font-900 text-text-primary leading-tight tracking-tight">
                                    ¿Listo para comprobar cuánto{' '}
                                    <span className="text-primary italic">puedes ahorrar</span>?
                                </h2>
                                <p className="text-sm md:text-base text-text-secondary font-medium leading-relaxed">
                                    Sube tu factura en 30 segundos o crea una cuenta gratuita para recibir alertas reales cuando baje tu tarifa.
                                </p>
                                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 pt-1">
                                    {['100% gratis', 'Sin llamadas comerciales', 'Alertas reales de bajada'].map((label) => (
                                        <span key={label} className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                                            <span className="w-4 h-4 rounded-full bg-accent/15 text-accent inline-flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3} />
                                            </span>
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center lg:items-end gap-3 shrink-0">
                                <Link
                                    href="/comparador?mode=upload"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary hover:bg-primary-hover text-white font-body font-bold text-sm rounded-xl shadow-lg shadow-primary/20 hover:-translate-y-0.5 active:scale-[0.98] transition-all whitespace-nowrap"
                                >
                                    Comparar mi factura
                                    <ArrowRight size={16} />
                                </Link>
                                <Link
                                    href="/registro"
                                    className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 bg-surface border border-border hover:border-primary/40 text-text-primary hover:text-primary font-body font-bold text-sm rounded-xl transition-all whitespace-nowrap"
                                >
                                    Activar alertas gratis
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
