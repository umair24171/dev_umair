import { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/posts';
import { products } from '@/lib/products';
import { projects, services, site } from '@/lib/site';
import { agentProjects, agentProjectPath } from '@/lib/agent-portfolio';
export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = ['', '/about', '/work', '/blog', '/services', '/privacy', '/pricing', '/contact', '/security', '/evidence', '/samples', '/samples/inquiry-pilot-scope', '/samples/inquiry-pilot-operating-notes', ...projects.map(p=>`/work/${p.slug}`), ...agentProjects.map(p=>agentProjectPath(p.slug)), ...services.map(s=>`/services/${s.slug}`)];
  staticPaths.push('/tools', '/tools/csv-column-mapper', '/tools/form-delivery-check', '/tools/meta-lead-delivery-audit', '/products', '/product-terms', '/refunds', ...products.map(product => '/products/' + product.slug));
  return [
    ...staticPaths.map(path => ({ url: site.url + path })),
    ...getAllPosts().map(post => ({ url: site.url + '/blog/' + post.slug, lastModified: new Date(post.updated || post.date) })),
  ];
}
