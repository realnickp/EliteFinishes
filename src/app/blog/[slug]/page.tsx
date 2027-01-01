import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calendar } from "lucide-react";
import { Section } from "@/components/shared/Section";
import { CTAButton } from "@/components/shared/CTAButton";
import { BlogPostSchema } from "@/components/shared/SchemaOrg";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { BLOG_POSTS, getBlogPost } from "@/lib/blog-data";
import { SITE } from "@/lib/constants";
import { clampDescription } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return {
    title: { absolute: post.title },
    description: clampDescription(post.description),
    alternates: { canonical: `${SITE.url}/blog/${slug}` },
    openGraph: {
      siteName: "Elite Finishes",
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updatedAt || post.date,
      url: `${SITE.url}/blog/${slug}`,
      images: [{ url: "/images/og-default.jpg", width: 1200, height: 630, alt: "Elite Finishes, painting and remodeling in Baltimore, MD" }],
    },
  };
}

/** Bold and [text](/url) links inside a line. Post content is our own, not user input. */
function inline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      (_m, label: string, href: string) =>
        `<a href="${href}" class="font-semibold text-foreground underline underline-offset-2 hover:text-brand"${
          href.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : ""
        }>${label}</a>`
    );
}

function renderMarkdown(content: string) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listItems: string[] = [];

  function flushList() {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc pl-6 space-y-1 text-muted-foreground mb-4">
          {listItems.map((item, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
          ))}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  }

  function parseTableRow(row: string): string[] {
    return row.split("|").slice(1, -1).map((cell) => cell.trim());
  }

  function isTableSeparator(line: string): boolean {
    return /^\|[\s:-]+\|/.test(line) && line.includes("---");
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1].trim())
    ) {
      flushList();
      const headers = parseTableRow(trimmed);
      i++;
      const rows: string[][] = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
        i++;
        rows.push(parseTableRow(lines[i].trim()));
      }
      elements.push(
        <div key={`table-${i}`} className="overflow-x-auto mb-6 rounded-xl border border-border/50">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-warm-bg">
                {headers.map((h, hi) => (
                  <th key={hi} className="px-4 py-3 text-left font-bold text-foreground border-b border-border/40" dangerouslySetInnerHTML={{ __html: inline(h) }} />
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className={ri % 2 === 1 ? "bg-warm-bg/50" : ""}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-4 py-3 text-muted-foreground border-b border-border/20" dangerouslySetInnerHTML={{ __html: inline(cell) }} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // A picture on its own line: ![alt](/images/blog/...)
    const img = trimmed.match(/^!\[([^\]]*)\]\((\/[^)\s]+)\)$/);
    if (img) {
      flushList();
      elements.push(
        <figure key={`img-${i}`} className="my-8 overflow-hidden rounded-xl">
          <Image src={img[2]} alt={img[1]} width={1600} height={900} sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full object-cover" />
        </figure>
      );
      continue;
    }

    if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h2 key={`h2-${i}`} className="text-2xl font-bold mt-8 mb-4">
          {trimmed.replace("## ", "")}
        </h2>
      );
    } else if (trimmed.startsWith("### ")) {
      flushList();
      elements.push(
        <h3 key={`h3-${i}`} className="text-xl font-bold mt-6 mb-3">
          {trimmed.replace("### ", "")}
        </h3>
      );
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      inList = true;
      const content = inline(trimmed.replace(/^[-*] /, ""));
      listItems.push(content);
    } else if (/^\d+\. /.test(trimmed)) {
      flushList();
      inList = true;
      const content = inline(trimmed.replace(/^\d+\. /, ""));
      listItems.push(content);
    } else if (trimmed === "") {
      flushList();
    } else {
      flushList();
      const html = inline(trimmed);
      elements.push(
        <p key={`p-${i}`} className="text-muted-foreground leading-relaxed mb-4" dangerouslySetInnerHTML={{ __html: html }} />
      );
    }
  }
  flushList();
  return elements;
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) notFound();

  return (
    <>
      <BlogPostSchema
        title={post.title}
        description={post.description}
        slug={post.slug}
        datePublished={post.date}
        dateModified={post.updatedAt}
        image={post.image}
        author={post.author}
      />

      <Breadcrumbs items={[
        { label: "Blog", href: "/blog" },
        { label: post.title },
      ]} />

      <article>
      <section className="bg-primary text-primary-foreground py-12 md:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-sm text-primary-foreground/60 hover:text-brand transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Blog
          </Link>
          <div className="flex items-center gap-2 text-sm text-primary-foreground/60 mb-4">
            <Calendar className="h-4 w-4" />
            {new Date(`${post.date}T12:00:00`).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
            <span>&middot;</span>
            <span>{post.category}</span>
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight">
            {post.title}
          </h1>
          {post.author && (
            <p className="mt-4 text-sm text-primary-foreground/70">
              Written by{" "}
              <Link href="/about" className="font-semibold text-primary-foreground underline underline-offset-2 hover:text-brand">{post.author}</Link>, owner of Elite Finishes
            </p>
          )}
        </div>
      </section>

      <Section>
        <div className="mx-auto max-w-4xl">
          <div className="relative rounded-2xl overflow-hidden mb-10 aspect-[16/9]">
            <Image
              src={post.image}
              alt={post.imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 896px"
              priority
            />
          </div>

          <div className="prose-custom">
            {renderMarkdown(post.content)}
          </div>

          {/* Author Bio */}
          {post.author ? (
            <div className="mt-10 flex items-start gap-4 p-6 rounded-2xl bg-warm-bg border border-border/30">
              <div className="flex-shrink-0 h-14 w-14 rounded-full bg-gradient-to-br from-brand to-brand-dark flex items-center justify-center text-white font-bold text-xl">
                {post.author.split(" ").map((n) => n[0]).join("")}
              </div>
              <div>
                <p className="font-bold text-sm">
                  <Link href="/about" className="hover:text-brand">{post.author}</Link>
                </p>
                <p className="text-xs text-muted-foreground mb-2">Owner, Elite Finishes ({SITE.license})</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {post.author} owns Elite Finishes, a family owned, licensed and insured painting and home remodeling company serving Baltimore City and Baltimore, Anne Arundel and Howard counties. He comes out for estimates himself.
                </p>
              </div>
            </div>
          ) : (
          <div className="mt-10 flex items-start gap-4 p-6 rounded-2xl bg-warm-bg border border-border/30">
            <div className="flex-shrink-0 h-14 w-14 rounded-full bg-gradient-to-br from-brand to-brand-dark flex items-center justify-center text-white font-bold text-xl">
              EF
            </div>
            <div>
              <p className="font-bold text-sm">Elite Finishes Team</p>
              <p className="text-xs text-muted-foreground mb-2">Licensed Contractors at Elite Finishes</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Elite Finishes is a licensed painting and home remodeling company ({SITE.license}) serving Baltimore City, Baltimore County, Anne Arundel County, and Howard County, Maryland.
                Our team has completed hundreds of interior and exterior painting, kitchen, bathroom, flooring, and full remodeling projects throughout the Baltimore metro area.
                We write about what Maryland homeowners should know before starting their next home improvement project.
              </p>
            </div>
          </div>
          )}

          {/* End-of-post CTA */}
          <div className="mt-12 rounded-2xl bg-warm-bg border border-border/50 p-8 text-center">
            <h3 className="text-2xl font-bold mb-3">
              Ready to Get Started on Your {post.relatedService} Project?
            </h3>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              We provide free estimates for all {post.relatedService.toLowerCase()} projects in Baltimore and surrounding Maryland communities.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <CTAButton href="/quote" size="lg">
                Get a Free Estimate
                <ArrowRight className="h-5 w-5" />
              </CTAButton>
              <CTAButton href={`/services/${post.relatedServiceSlug}`} variant="outline">
                Learn About {post.relatedService}
              </CTAButton>
            </div>
          </div>
        </div>
      </Section>
      </article>
    </>
  );
}
