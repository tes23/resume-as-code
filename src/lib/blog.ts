import { getCollection } from "astro:content";
import { CONFIG } from "@/data/config";
import { paginate } from "@/lib/pagination";

/** All blog list pages, newest post first. Page n holds posts (n-1)*size+1 to n*size. */
export async function getBlogPages() {
  const posts = await getCollection("blog");
  const sorted = [...posts].sort(
    (a, b) => new Date(b.data.publishedAt).getTime() - new Date(a.data.publishedAt).getTime(),
  );
  const pageSize = CONFIG.blog.postsPerPage;
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  return Array.from({ length: totalPages }, (_, i) => {
    const { items, pagination } = paginate(sorted, { page: i + 1, pageSize });
    return {
      pageSize,
      totalPosts: sorted.length,
      pagination,
      posts: items.map((post) => ({ id: post.id, title: post.data.title, publishedAt: post.data.publishedAt })),
    };
  });
}
