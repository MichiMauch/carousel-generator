import { NextRequest, NextResponse } from 'next/server'
import { extractBlogContent } from '@/lib/scraper'
import { generateCarouselContent, generateCarouselFromPrompt, CarouselContent } from '@/lib/openai'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, prompt, slideCount = 5 } = body

    let carouselContent: CarouselContent

    if (prompt) {
      // Prompt-Modus (DeLuxe): Slides direkt aus Prompt generieren
      carouselContent = await generateCarouselFromPrompt(prompt, slideCount)
    } else if (url) {
      // URL-Modus: Content von URL extrahieren
      const blogContent = await extractBlogContent(url)
      carouselContent = await generateCarouselContent(
        blogContent.title,
        blogContent.content,
        url,
        slideCount
      )
    } else {
      return NextResponse.json(
        { error: 'URL oder Prompt erforderlich' },
        { status: 400 }
      )
    }

    return NextResponse.json(carouselContent)
  } catch (error) {
    console.error('Generate error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Generation failed' },
      { status: 500 }
    )
  }
}
