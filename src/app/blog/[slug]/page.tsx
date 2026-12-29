import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Link from "next/link";
import Image from "next/image";
import { blogPosts, renderPostContent } from "@/lib/blogData";
import { notFound } from "next/navigation";
import JsonLd, { getBreadcrumbSchema, getArticleSchema } from "@/components/seo/JsonLd";
import { ChevronRight, Calendar, Clock, ArrowRight } from "lucide-react";
import { Metadata } from "next";
import TableOfContents from "@/components/blog/TableOfContents";

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  
  if (!post) {
    return { title: 'Artículo no encontrado' }
  }
  
  return {
    title: post.seoTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt?.slice(0, 155),
    openGraph: {
      title: post.title,
      description: post.metaDescription ?? post.excerpt?.slice(0, 155),
      url: `https://www.tumejortarifaluz.es/blog/${slug}`,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.dateUpdated,
      images: post.image 
        ? [{ url: `https://www.tumejortarifaluz.es${post.image}`, 
             width: 1200, height: 630 }] 
        : [],
    },
    alternates: {
      canonical: `https://www.tumejortarifaluz.es/blog/${slug}`
    }
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const post = blogPosts.find((p) => p.slug === slug);

    if (!post) {
        notFound();
    }

    // Related posts: prioriza la misma categoría, y rellena con los más recientes
    const relatedPosts = blogPosts
        .filter((p) => p.id !== post.id)
        .sort((a, b) => {
            const aSameCategory = a.category === post.category ? 0 : 1;
            const bSameCategory = b.category === post.category ? 0 : 1;
            if (aSameCategory !== bSameCategory) return aSameCategory - bSameCategory;
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        })
        .slice(0, 3);

    return (
        <>
            <Navbar />
            <JsonLd data={getBreadcrumbSchema([
                { name: "Inicio", item: "/" },
                { name: "Blog", item: "/blog" },
                { name: post.title, item: `/blog/${post.slug}` }
            ])} />
            <JsonLd data={{
                ...getArticleSchema(post),
                datePublished: post.date,
                dateModified: post.dateUpdated || post.date,
                author: {
                    "@type": "Person",
                    "name": "Iván González",
                    "url": "https://www.tumejortarifaluz.es/sobre-nosotros",
                    "sameAs": post.author.social ? Object.values(post.author.social).filter(Boolean) : []
                }
            }} />
            {post.faqData && post.faqData.length > 0 && (
                <JsonLd data={{
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    "mainEntity": post.faqData.map((faq: { question: string; answer: string }) => ({
                        "@type": "Question",
                        "name": faq.question,
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": faq.answer
                        }
                    }))
                }} />
            )}
            <main className="min-h-screen bg-background pt-6 sm:pt-8 pb-14 sm:pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Breadcrumbs */}
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[11px] font-bold text-text-muted uppercase tracking-wider mb-8">
                        <Link href="/" className="hover:text-primary transition-colors">Inicio</Link>
                        <ChevronRight size={10} />
                        <Link href="/blog" className="hover:text-primary transition-colors">Blog</Link>
                        <ChevronRight size={10} />
                        <span className="text-text-primary truncate max-w-[200px]">{post.title}</span>
                    </nav>

                    {/* Article Header */}
                    <header className="mb-12">
                        <div className="flex flex-wrap items-center gap-4 mb-6">
                            <Link 
                                href="/blog" 
                                className="bg-primary text-white text-[11px] font-bold px-4 py-1.5 rounded-full uppercase tracking-wider hover:bg-primary-hover transition-colors shadow-lg shadow-primary/10"
                            >
                                {post.category}
                            </Link>
                            <span className="flex items-center gap-1.5 text-[11px] font-bold text-text-muted uppercase tracking-wider">
                                <Clock size={12} />
                                {post.readTime}
                            </span>
                            <span className="flex items-center gap-1.5 text-[11px] font-bold text-text-muted uppercase tracking-wider">
                                <Calendar size={12} />
                                Última actualización: {new Date(post.dateUpdated || post.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
                            </span>
                        </div>
                        <h1 className="text-3xl md:text-5xl font-900 text-text-primary mb-8 leading-[1.15] tracking-tight">
                            {post.title}
                        </h1>
                        <div className="flex items-center gap-4 py-6 border-y border-border">
                            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary font-bold shadow-inner overflow-hidden">
                                {post.author.avatar ? (
                                    <Image src={post.author.avatar} alt={post.author.name} width={48} height={48} className="object-cover" />
                                ) : (
                                    post.author.name.charAt(0)
                                )}
                            </div>
                            <div>
                                <p className="text-sm font-900 text-text-primary">{post.author.name}</p>
                                <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                                    Especialista en Ahorro Energético
                                </p>
                            </div>
                        </div>
                    </header>

                    {/* Featured Image */}
                    <div className="relative aspect-video rounded-[2.5rem] overflow-hidden mb-12 shadow-2xl group">
                        <Image
                            src={post.image}
                            alt={post.imageAlt}
                            fill
                            sizes="(max-width: 1024px) 100vw, 896px"
                            className="object-cover group-hover:scale-105 transition-transform duration-1000"
                            priority
                        />
                    </div>

                    {/* Table of Contents */}
                    <TableOfContents content={post.content} />

                    {/* Content */}
                    <article
                        className="prose prose-lg dark:prose-invert mx-auto
              prose-headings:font-900 prose-headings:tracking-tight prose-headings:text-slate-900 dark:prose-headings:text-white
              prose-h2:text-3xl prose-h2:mb-8 prose-h2:mt-16 prose-h2:border-l-4 prose-h2:border-primary prose-h2:pl-6
              prose-h3:text-xl prose-h3:mt-12
              prose-p:text-slate-600 dark:prose-p:text-slate-400 prose-p:leading-relaxed
              prose-strong:text-slate-900 dark:prose-strong:text-white
              prose-li:text-slate-600 dark:prose-li:text-slate-400"
                        dangerouslySetInnerHTML={{ __html: renderPostContent(post.content) }}
                    />

                    {/* Author Bio Section */}
                    <div className="mt-20 p-6 sm:p-10 bg-surface rounded-[2.5rem] border border-border flex flex-col md:flex-row items-center gap-8 text-center md:text-left shadow-sm">
                        <div className="w-24 h-24 rounded-3xl bg-primary/20 flex items-center justify-center text-primary font-bold overflow-hidden shadow-2xl shrink-0">
                            {post.author.avatar ? (
                                <Image src={post.author.avatar} alt={post.author.name} width={96} height={96} className="object-cover" />
                            ) : (
                                <span className="text-4xl">{post.author.name.charAt(0)}</span>
                            )}
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-900 text-text-primary">Acerca del autor: <span className="text-primary">{post.author.name}</span></h2>
                            <p className="text-sm text-text-secondary leading-relaxed">
                                {post.author.description}
                            </p>
                            <div className="flex items-center justify-center md:justify-start gap-4 pt-2">
                                <Link href="/sobre-nosotros" className="text-[11px] font-bold uppercase tracking-wider text-primary hover:underline">Saber más sobre nosotros</Link>
                            </div>
                        </div>
                    </div>

                    {/* Share Section */}
                    <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-text-muted">¿Te ha resultado útil? Compártelo:</p>
                        <div className="flex items-center gap-3">
                            <a
                                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://www.tumejortarifaluz.es/blog/${post.slug}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Compartir en Facebook"
                                className="w-12 h-12 rounded-2xl bg-surface-2 flex items-center justify-center hover:bg-[#1877F2] hover:text-white transition-all text-slate-500 dark:text-slate-300 shadow-sm border border-border group"
                                title="Compartir en Facebook"
                            >
                                <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform" aria-hidden="true">
                                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                                </svg>
                            </a>
                            <a
                                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(`https://www.tumejortarifaluz.es/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Compartir en X"
                                className="w-12 h-12 rounded-2xl bg-surface-2 flex items-center justify-center hover:bg-black hover:text-white transition-all text-slate-500 dark:text-slate-300 shadow-sm border border-border group"
                                title="Compartir en X (Twitter)"
                            >
                                <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform" aria-hidden="true">
                                    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                                </svg>
                            </a>
                            <a
                                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://www.tumejortarifaluz.es/blog/${post.slug}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Compartir en LinkedIn"
                                className="w-12 h-12 rounded-2xl bg-surface-2 flex items-center justify-center hover:bg-[#0A66C2] hover:text-white transition-all text-slate-500 dark:text-slate-300 shadow-sm border border-border group"
                                title="Compartir en LinkedIn"
                            >
                                <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform" aria-hidden="true">
                                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                                    <rect width="4" height="12" x="2" y="9" />
                                    <circle cx="4" cy="4" r="2" />
                                </svg>
                            </a>
                        </div>
                    </div>

                    {/* Related Posts */}
                    <div className="mt-32">
                        <div className="flex items-end justify-between mb-10">
                            <div>
                                <p className="text-[11px] font-bold text-primary uppercase tracking-[0.2em] mb-4">Sigue aprendiendo</p>
                                <h2 className="text-3xl md:text-4xl font-900 text-text-primary tracking-tighter">Artículos relacionados</h2>
                            </div>
                            <Link href="/blog" className="hidden sm:flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary group">
                                Ver todo el blog
                                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            {relatedPosts.map((rPost) => (
                                <Link key={rPost.id} href={`/blog/${rPost.slug}`} className="group space-y-4">
                                    <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-lg">
                                        <Image
                                            src={rPost.image}
                                            alt={rPost.imageAlt}
                                            fill
                                            sizes="(max-width: 768px) 100vw, 33vw"
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <div className="absolute top-4 left-4">
                                            <span className="bg-white/95 backdrop-blur-sm text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider text-slate-900">
                                                {rPost.category}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-[11px] font-bold text-text-muted uppercase tracking-wider">
                                            <Clock size={12} />
                                            {rPost.readTime}
                                        </div>
                                        <h3 className="text-lg font-900 text-text-primary group-hover:text-primary transition-colors leading-tight">
                                            {rPost.title}
                                        </h3>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
