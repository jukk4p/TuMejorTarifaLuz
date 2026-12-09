"use client";

import { useEffect, useState } from "react";
import { List } from "lucide-react";

interface TocItem {
  id: string;
  text: string;
}

export default function TableOfContents({ content }: { content: string }) {
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    // Encuentra los H2 con id, tolerando marcado anidado (ej. <strong>) dentro del texto
    const h2Regex = /<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g;
    const items: TocItem[] = [];
    let match;

    while ((match = h2Regex.exec(content)) !== null) {
      const text = match[2].replace(/<[^>]+>/g, "").trim();
      if (text) items.push({ id: match[1], text });
    }
    setToc(items);
  }, [content]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-100px 0px -60% 0px" }
    );

    toc.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [toc]);

  if (toc.length === 0) return null;

  return (
    <div className="bg-primary/5 dark:bg-primary/10 rounded-2xl p-[16px_20px] mb-12 border border-primary/15 shadow-sm">
      <div className="flex items-center gap-2 mb-4 text-primary">
        <List size={16} aria-hidden="true" />
        <h2 className="text-[14px] font-bold uppercase tracking-widest">En este artículo:</h2>
      </div>
      <nav>
        <ul className="flex flex-col gap-[6px]">
          {toc.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={`text-[14px] transition-colors flex items-center gap-2 ${
                    isActive
                      ? "font-bold text-primary"
                      : "font-medium text-text-secondary hover:text-primary"
                  }`}
                  onClick={(e) => {
                    e.preventDefault();
                    const target = document.getElementById(item.id);
                    if (target) {
                      const offset = 100; // Offset for navbar
                      const elementPosition = target.getBoundingClientRect().top;
                      const offsetPosition = elementPosition + window.pageYOffset - offset;
                      window.scrollTo({
                        top: offsetPosition,
                        behavior: "smooth"
                      });
                    }
                  }}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-primary" : "bg-primary/20"}`} />
                  {item.text}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
