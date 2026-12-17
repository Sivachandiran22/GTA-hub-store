'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

interface BlogPostType {
  id: string;
  title: string;
  slug: string;
  content: string;
  author: string;
  category: string;
  imageUrl: string | null;
  publishedAt: string;
}

/** Install guides: each guide opens in place, so nothing links to a page that does not exist. */
export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch('/api/blogs')
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((d) => setPosts(d.posts || []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="wrap py-16 lg:py-24">
      <h1 className="display t-h1 text-ink max-w-[16ch]">Install guides</h1>
      <p className="t-lead mt-6 text-muted measure">
        How to install peds, props and maps on FiveM and single player, and how to get our 3D models into your engine.
      </p>

      {loading ? (
        <div className="mt-14 grid gap-10 md:grid-cols-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i}>
              <div className="aspect-video rounded-2xl bg-surface" />
              <div className="mt-5 h-6 w-2/3 rounded bg-surface" />
              <div className="mt-3 h-4 w-1/2 rounded bg-surface" />
            </div>
          ))}
        </div>
      ) : posts.length > 0 ? (
        <div className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-2">
          {posts.map((post) => (
            <article key={post.id} className="flex flex-col">
              {post.imageUrl && !broken[post.id] && (
                <div className="photo aspect-video rounded-2xl">
                  <img
                    src={post.imageUrl}
                    alt=""
                    loading="lazy"
                    onError={() => setBroken((b) => ({ ...b, [post.id]: true }))}
                  />
                </div>
              )}
              <p className="mt-5 text-[15px] text-muted">
                {post.category} · {new Date(post.publishedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {/gta ?hub/i.test(post.author) ? BRAND.name : post.author}
              </p>
              <h2 className="display t-h3 mt-2 text-ink">{post.title}</h2>
              <details className="group mt-3">
                <summary className="cursor-pointer list-none text-muted [&::-webkit-details-marker]:hidden">
                  <span className="line-clamp-3 group-open:hidden">{post.content}</span>
                  <span className="link mt-3 inline-block text-ink group-open:hidden">Read the guide</span>
                  <span className="link hidden text-ink group-open:inline-block">Close the guide</span>
                </summary>
                <div className="mt-4 whitespace-pre-line text-ink/90 measure">{post.content}</div>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-14 rounded-2xl border border-line bg-surface p-8 sm:p-10">
          <h2 className="display t-h3 text-ink">Guides are on the way</h2>
          <p className="mt-3 text-muted measure">
            Every download already has install notes inside. Stuck on one? <Link href="/contact" className="link">Contact {BRAND.name}</Link> and we walk you through it.
          </p>
        </div>
      )}
    </div>
  );
}
