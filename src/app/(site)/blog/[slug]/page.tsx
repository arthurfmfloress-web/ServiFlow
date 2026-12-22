import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink } from "@/components/ui";
import { POSTS, findPost } from "@/lib/posts";

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) return { title: "Artigo não encontrado — ServiFlow" };
  return { title: `${post.title} — ServiFlow`, description: post.description };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <Link href="/blog" className="text-sm text-muted hover:text-ink">
        ← Voltar para o blog
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted">
        <Badge tone="neutral">{post.tag}</Badge>
        <span>{post.dateLabel}</span>
        <span>· {post.readingMinutes} min de leitura</span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink">{post.title}</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">{post.description}</p>
      <div className="mt-8 space-y-4 leading-relaxed text-ink/90">
        {post.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-10 rounded-2xl border border-line bg-canvas p-6">
        <p className="font-medium text-ink">Organize esses passos no ServiFlow</p>
        <p className="mt-1 text-sm text-muted">
          Teste de 14 dias sem cartão. Clientes, orçamentos, agenda, financeiro, estoque, contratos e NFS-e.
        </p>
        <ButtonLink href="/cadastro" className="mt-4">
          Criar conta gratuita
        </ButtonLink>
      </div>
      <Link href="/blog" className="mt-8 inline-block text-sm text-brand hover:underline">
        ← Ver outros artigos
      </Link>
    </article>
  );
}
