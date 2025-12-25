import * as cheerio from 'cheerio'

export interface BlogContent {
  title: string
  content: string
  url: string
}

export async function extractBlogContent(url: string): Promise<BlogContent> {
  const response = await fetch(url)
  const html = await response.text()
  const $ = cheerio.load(html)

  // Remove unwanted elements
  $('script, style, nav, header, footer, aside, .sidebar, .navigation, .menu, .comments').remove()

  // Try to find the title
  let title = ''
  const titleSelectors = [
    'h1',
    'article h1',
    '.post-title',
    '.entry-title',
    '.article-title',
    '[class*="title"]',
    'meta[property="og:title"]',
  ]

  for (const selector of titleSelectors) {
    if (selector.startsWith('meta')) {
      title = $(selector).attr('content') || ''
    } else {
      title = $(selector).first().text().trim()
    }
    if (title) break
  }

  // Try to find the main content
  let content = ''
  const contentSelectors = [
    'article',
    '.post-content',
    '.entry-content',
    '.article-content',
    '.content',
    'main',
    '[class*="content"]',
  ]

  for (const selector of contentSelectors) {
    const element = $(selector).first()
    if (element.length) {
      content = element.text().trim()
      if (content.length > 200) break
    }
  }

  // Fallback to body if no content found
  if (!content || content.length < 200) {
    content = $('body').text().trim()
  }

  // Clean up the content
  content = content
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim()

  return {
    title: title || 'Untitled',
    content,
    url,
  }
}
