/**
 * KenLive - RSS Feed Parser for English News
 * Fetches from https://kenlive.co.ke/feed/
 */
import Parser from 'rss-parser';

const RSS_FEED_URL = 'https://kenlive.co.ke/feed/';

export interface RSSArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  url: string;
  author: string;
  category: string;
  publishedAt: Date;
}

function extractFirstImage(html: string): string {
  if (!html) return '';
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch) return imgMatch[1];
  const srcsetMatch = html.match(/srcset=["']([^\s"']+)/i);
  if (srcsetMatch) return srcsetMatch[1];
  return '';
}

function stripHTML(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&hellip;/g, '…')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/\n/g, ' ')
    .trim();
}

function decodeHTML(text: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
    '&#8217;': "'",
    '&hellip;': '…'
  };
  return text.replace(/&[^;]+;/g, match => entities[match] || match);
}

export async function fetchEnglishRSSNews(): Promise<RSSArticle[]> {
  try {
    const parser: Parser = new Parser({
      customFields: {
        item: [
          ['content:encoded', 'contentEncoded'],
          ['dc:creator', 'creator']
        ]
      }
    });

    const feed = await parser.parseURL(RSS_FEED_URL);

    return feed.items.map((item: any) => ({
      id: item.guid || item.link || `${Date.now()}-${Math.random()}`,
      title: decodeHTML(item.title || ''),
      excerpt: stripHTML(item.contentSnippet || item.description || '').substring(0, 150) + '…',
      content: item.contentEncoded || item.content || item.description || '',
      imageUrl: extractFirstImage(item.contentEncoded || item.description || ''),
      url: item.link || '',
      author: item.creator || 'KenLive',
      category: (item.categories?.[0] || 'NEWS').toUpperCase(),
      publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
    }));
  } catch (error) {
    console.error('RSS feed fetch failed:', error);
    return [];
  }
}
