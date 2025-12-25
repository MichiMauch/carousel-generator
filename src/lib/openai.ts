import OpenAI from 'openai'

// Lazy initialization to avoid build-time errors
let openai: OpenAI | null = null

function getOpenAI(): OpenAI {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }
  return openai
}

export interface CarouselSlide {
  type: 'title' | 'content' | 'cta'
  title?: string
  subtitle?: string
  text?: string
}

export interface CarouselContent {
  slides: CarouselSlide[]
  url: string
  contentType: 'blog' | 'event' | 'news'
  ctaHeadline: string
}

// CTA-Texte basierend auf Content-Typ
const ctaHeadlines: Record<string, string> = {
  blog: 'Lies den ganzen Artikel',
  event: 'Jetzt anmelden',
  news: 'Mehr erfahren',
}

export async function generateCarouselContent(
  blogTitle: string,
  blogContent: string,
  blogUrl: string,
  slideCount: number = 5
): Promise<CarouselContent> {
  // Berechne ausgewogene Verteilung von Fragen und Antworten
  const contentSlides = slideCount - 2 // Ohne Title und CTA
  const questionCount = Math.floor(contentSlides / 2)
  const answerCount = contentSlides - questionCount

  // Dynamisches JSON-Beispiel generieren
  const slideExamples: string[] = [
    `{
      "type": "title",
      "title": "Aufmerksamkeitsstarker Titel (max 60 Zeichen)",
      "subtitle": "Hook der neugierig macht (max 100 Zeichen)"
    }`,
  ]

  // Fragen-Slides
  for (let i = 0; i < questionCount; i++) {
    slideExamples.push(`{
      "type": "content",
      "text": "Spannende Frage ${i + 1} zum Thema? (max 100 Zeichen)"
    }`)
  }

  // Antwort-Slides
  for (let i = 0; i < answerCount; i++) {
    slideExamples.push(`{
      "type": "content",
      "text": "Antwort/Key Insight ${i + 1} aus dem Artikel (max 150 Zeichen)"
    }`)
  }

  // CTA-Slide
  slideExamples.push(`{
      "type": "cta"
    }`)

  const prompt = `Du bist ein Social Media Experte für LinkedIn. Erstelle aus diesem Content ein LinkedIn Carousel mit ${slideCount} Slides.

TITEL: ${blogTitle}

INHALT:
${blogContent.substring(0, 4000)}

---

AUFGABE:
1. Erkenne zuerst, um welchen Content-Typ es sich handelt:
   - "blog" = Blog-Artikel, Tutorial, Anleitung
   - "event" = Veranstaltung, Webinar, Meetup, Konferenz
   - "news" = Neuigkeit, Ankündigung, Update

2. Erstelle genau ${slideCount} Slides im folgenden JSON-Format:

{
  "contentType": "blog|event|news",
  "slides": [
    ${slideExamples.join(',\n    ')}
  ]
}

WICHTIG:
- Slide 1: Muss sofort Aufmerksamkeit erregen und zum Weiterlesen animieren
- Slide 2-${1 + questionCount}: NUR Fragen stellen (keine Antworten!) - macht neugierig und animiert zum Weiterwischen
- Slide ${2 + questionCount}-${slideCount - 1}: Die wichtigsten Insights/Antworten aus dem Artikel
- Slide ${slideCount}: Immer type "cta" (Call-to-Action wird automatisch generiert)
- Schreibe in der Ich/Wir-Form (persönlich, authentisch)
- Kurze, prägnante Sätze
- Emojis sparsam verwenden (max 1 pro Slide)
- Alles auf Deutsch!

Antworte NUR mit dem JSON, ohne zusätzlichen Text.`

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
  })

  const content = response.choices[0]?.message?.content || ''

  try {
    // JSON aus der Antwort extrahieren
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])
    const contentType = parsed.contentType || 'blog'

    return {
      slides: parsed.slides,
      url: blogUrl,
      contentType,
      ctaHeadline: ctaHeadlines[contentType] || ctaHeadlines.blog,
    }
  } catch {
    // Fallback wenn JSON-Parsing fehlschlägt
    console.error('Failed to parse OpenAI response:', content)

    // Dynamische Fallback-Slides generieren
    const fallbackSlides: CarouselSlide[] = [
      { type: 'title', title: blogTitle, subtitle: 'Swipe für mehr →' },
    ]

    for (let i = 0; i < contentSlides; i++) {
      fallbackSlides.push({
        type: 'content',
        text: i < questionCount
          ? 'Was steckt dahinter?'
          : 'Lies den vollständigen Artikel für alle Details.'
      })
    }

    fallbackSlides.push({ type: 'cta' })

    return {
      slides: fallbackSlides,
      url: blogUrl,
      contentType: 'blog',
      ctaHeadline: ctaHeadlines.blog,
    }
  }
}

export async function generateCarouselFromPrompt(
  userPrompt: string,
  slideCount: number = 5
): Promise<CarouselContent> {
  // Berechne ausgewogene Verteilung
  const contentSlides = slideCount - 2 // Ohne Title und CTA

  const prompt = `Du bist ein Social Media Experte für LinkedIn. Erstelle ein LinkedIn Carousel mit ${slideCount} Slides basierend auf dieser Anfrage:

"${userPrompt}"

---

AUFGABE:
Erstelle genau ${slideCount} Slides im folgenden JSON-Format:

{
  "slides": [
    {
      "type": "title",
      "title": "Aufmerksamkeitsstarker Titel (max 60 Zeichen)",
      "subtitle": "Hook der neugierig macht (max 100 Zeichen)"
    },
    ... ${contentSlides} Content-Slides mit je:
    {
      "type": "content",
      "title": "Kurzer Slide-Titel (max 40 Zeichen)",
      "text": "Hauptinhalt des Slides (max 150 Zeichen)"
    },
    {
      "type": "cta",
      "title": "Call-to-Action Headline",
      "subtitle": "Kurzer CTA-Text"
    }
  ]
}

WICHTIG:
- Slide 1 (title): Muss sofort Aufmerksamkeit erregen
- Slide 2-${slideCount - 1} (content): Die wichtigsten Punkte zum Thema, jeder mit einem prägnanten Titel
- Slide ${slideCount} (cta): Motivierender Call-to-Action
- Schreibe in der Ich/Wir-Form (persönlich, authentisch)
- Kurze, prägnante Sätze
- Emojis sparsam verwenden (max 1 pro Slide)
- Alles auf Deutsch!

Antworte NUR mit dem JSON, ohne zusätzlichen Text.`

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
  })

  const content = response.choices[0]?.message?.content || ''

  try {
    // JSON aus der Antwort extrahieren
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])

    return {
      slides: parsed.slides,
      url: '',
      contentType: 'blog',
      ctaHeadline: parsed.slides[parsed.slides.length - 1]?.title || 'Mehr erfahren',
    }
  } catch {
    // Fallback wenn JSON-Parsing fehlschlägt
    console.error('Failed to parse OpenAI response:', content)

    // Dynamische Fallback-Slides generieren
    const fallbackSlides: CarouselSlide[] = [
      { type: 'title', title: 'Carousel', subtitle: 'Swipe für mehr →' },
    ]

    for (let i = 0; i < contentSlides; i++) {
      fallbackSlides.push({
        type: 'content',
        title: `Punkt ${i + 1}`,
        text: 'Content wird generiert...'
      })
    }

    fallbackSlides.push({ type: 'cta', title: 'Mehr erfahren', subtitle: 'Folge mir für mehr!' })

    return {
      slides: fallbackSlides,
      url: '',
      contentType: 'blog',
      ctaHeadline: 'Mehr erfahren',
    }
  }
}
