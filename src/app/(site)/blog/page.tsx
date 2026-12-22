import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { POSTS } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog — ServiFlow",
  description: "Artigos práticos sobre gestão, precificação, NFS-e e rotina de empresas prestadoras de serviços.",
};

export default function BlogPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <Badge tone="brand">Blog</Badge>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">Conteúdo para prestadores de serviços</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Dicas práticas de gestão, precificação, fiscal e operação para quem vive de atender clientes.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {POSTS.map((post) => (
          <Card key={post.slug} className="flex flex-col p-6">
            <div className="flex items-center gap-2 text-xs text-muted">
              <Badge tone="neutral">{post.tag}</Badge>
              <span>{post.dateLabel}</span>
              <span>· {post.readingMinutes} min de leitura</span>
            </div>
            <h2 className="mt-3 text-lg font-semibold text-ink">
              <Link href={`/blog/${post.slug}`} className="hover:text-brand">
                {post.title}
              </Link>
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{post.description}</p>
            <Link href={`/blog/${post.slug}`} className="mt-4 text-sm font-medium text-brand hover:underline">
              Ler artigo →
            </Link>
          </Card>
        ))}
      </div>
    </section>
  );
}
