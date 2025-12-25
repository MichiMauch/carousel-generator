'use client'

import { useState } from 'react'
import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'

interface CarouselSlide {
  type: 'title' | 'content' | 'cta'
  title?: string
  subtitle?: string
  text?: string
  background?: 'dark' | 'light'
  icon?: string
  showBorder?: boolean
}

// Available icons for content slides
const AVAILABLE_ICONS = [
  { id: '', label: 'Kein Icon' },
  { id: 'floppy-disc', label: 'Floppy Disc' },
  { id: 'glass', label: 'Glas' },
  { id: 'goal', label: 'Ziel' },
  { id: 'headache', label: 'Kopfschmerzen' },
  { id: 'plant', label: 'Pflanze' },
  { id: 'rocket', label: 'Rakete' },
  { id: 'sprout', label: 'Sprössling' },
]

interface CTAData {
  headline: string
  subtext: string
}

interface CarouselContent {
  slides: CarouselSlide[]
  url: string
  ctaHeadline?: string
}

export default function Home() {
  // Mode: 'ai', 'manual' or 'deluxe'
  const [mode, setMode] = useState<'ai' | 'manual' | 'deluxe'>('ai')

  // Common state
  const [slideCount, setSlideCount] = useState(6)
  const [websiteUrl, setWebsiteUrl] = useState('netnode.ch')
  const [authorName, setAuthorName] = useState('')
  const [authorAvatar, setAuthorAvatar] = useState('')
  const [slides, setSlides] = useState<CarouselSlide[]>([])
  const [ctaData, setCtaData] = useState<CTAData>({ headline: '', subtext: '' })
  const [showPreview, setShowPreview] = useState(false)

  // AI mode state
  const [blogUrl, setBlogUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiCarousel, setAiCarousel] = useState<CarouselContent | null>(null)
  const [editingAiSlide, setEditingAiSlide] = useState<number | null>(null)

  // DeLuxe mode state
  const [deluxePrompt, setDeluxePrompt] = useState('')

  // Initialize slides for manual mode (start with Title + 1 Content + CTA)
  const initializeSlides = () => {
    const newSlides: CarouselSlide[] = [
      {
        type: 'title',
        title: slides[0]?.title || '',
        subtitle: slides[0]?.subtitle || '',
      },
      {
        type: 'content',
        title: slides[1]?.title || '',
        text: slides[1]?.text || '',
      },
      { type: 'cta' },
    ]
    setSlides(newSlides)
  }

  // Add a new content slide (for manual mode)
  const addSlide = () => {
    if (slides.length >= 10) return
    const newSlides = [...slides]
    // Insert before the CTA slide
    newSlides.splice(slides.length - 1, 0, {
      type: 'content',
      title: '',
      text: '',
    })
    setSlides(newSlides)
  }

  // Remove a content slide (for manual mode)
  const removeSlide = (index: number) => {
    const contentSlides = slides.filter(s => s.type === 'content')
    if (contentSlides.length <= 1) return
    const newSlides = slides.filter((_, i) => i !== index)
    setSlides(newSlides)
  }

  const handleSlideCountChange = (count: number) => {
    setSlideCount(count)
  }

  const updateSlide = (index: number, updates: Partial<CarouselSlide>) => {
    const newSlides = [...slides]
    newSlides[index] = { ...newSlides[index], ...updates }
    setSlides(newSlides)
  }

  // Update AI-generated slide
  const updateAiSlide = (index: number, updates: Partial<CarouselSlide>) => {
    if (!aiCarousel) return
    const newSlides = [...aiCarousel.slides]
    newSlides[index] = { ...newSlides[index], ...updates }
    setAiCarousel({ ...aiCarousel, slides: newSlides })
  }

  // AI Mode: Generate from URL
  const generateFromUrl = async () => {
    if (!blogUrl) {
      setError('Bitte gib eine URL ein')
      return
    }

    setLoading(true)
    setError('')
    setAiCarousel(null)
    setShowPreview(false)

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: blogUrl,
          slideCount,
        }),
      })

      if (!response.ok) {
        throw new Error('Generation fehlgeschlagen')
      }

      const data = await response.json()
      setAiCarousel(data)
      setShowPreview(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten')
    } finally {
      setLoading(false)
    }
  }

  // DeLuxe Mode: Generate from free-form prompt
  const generateFromPrompt = async () => {
    if (!deluxePrompt.trim()) {
      setError('Bitte gib einen Prompt ein')
      return
    }

    setLoading(true)
    setError('')
    setSlides([])
    setShowPreview(false)

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: deluxePrompt,
          slideCount,
        }),
      })

      if (!response.ok) {
        throw new Error('Generation fehlgeschlagen')
      }

      const data = await response.json()

      // Convert AI response to editable slides format
      const generatedSlides: CarouselSlide[] = data.slides.map((slide: { type: string; title?: string; subtitle?: string; text?: string }) => ({
        type: slide.type as 'title' | 'content' | 'cta',
        title: slide.title || '',
        subtitle: slide.subtitle || '',
        text: slide.text || '',
        background: 'dark' as const,
        icon: '',
        showBorder: true,
      }))

      setSlides(generatedSlides)
      setCtaData({
        headline: data.slides[data.slides.length - 1]?.title || '',
        subtext: data.slides[data.slides.length - 1]?.subtitle || ''
      })
      setShowPreview(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten')
    } finally {
      setLoading(false)
    }
  }

  // Manual Mode: Show preview
  const generatePreview = () => {
    if (slides.length === 0) {
      initializeSlides()
    }
    setShowPreview(true)
  }

  // Get slide URL for rendering
  const getSlideUrl = (slide: CarouselSlide, index: number) => {
    const params = new URLSearchParams()

    params.set('type', slide.type)
    params.set('number', String(index + 1))
    params.set('url', mode === 'ai' && aiCarousel ? aiCarousel.url : websiteUrl)

    // Manual, DeLuxe and AI mode all get the same rendering style
    params.set('manual', 'true')

    if (slide.type === 'title') {
      params.set('title', slide.title || '')
      params.set('subtitle', slide.subtitle || '')
    } else if (slide.type === 'content') {
      params.set('title', slide.title || '')
      params.set('text', slide.text || '')
      // Background, icon and border for content slides
      if (slide.background) {
        params.set('background', slide.background)
      }
      if (slide.icon) {
        params.set('icon', slide.icon)
      }
      // Default is true (show border)
      params.set('showBorder', slide.showBorder === false ? 'false' : 'true')
    } else if (slide.type === 'cta') {
      if (mode === 'ai' && aiCarousel?.ctaHeadline) {
        params.set('ctaHeadline', aiCarousel.ctaHeadline)
      } else {
        params.set('ctaHeadline', ctaData.headline)
        params.set('ctaSubtext', ctaData.subtext)
      }
      params.set('authorName', authorName)
      params.set('authorAvatar', authorAvatar)
    }

    // Cache-buster based on slide content to force image refresh after edits
    const cacheKey = `${slide.type}-${(slide.title || '').slice(0, 20)}-${(slide.text || '').slice(0, 20)}-${slide.background || 'dark'}-${slide.showBorder !== false}-${slide.icon || ''}`
    return `/api/slide?${params.toString()}&_=${encodeURIComponent(cacheKey)}`
  }

  // Get current slides based on mode
  const getCurrentSlides = (): CarouselSlide[] => {
    if (mode === 'ai' && aiCarousel) {
      return aiCarousel.slides
    }
    return slides
  }

  // Download functions
  const downloadZip = async () => {
    const currentSlides = getCurrentSlides()
    if (currentSlides.length === 0) return

    const zip = new JSZip()

    for (let i = 0; i < currentSlides.length; i++) {
      const slideUrl = getSlideUrl(currentSlides[i], i)
      const response = await fetch(slideUrl)
      const blob = await response.blob()
      zip.file(`slide-${i + 1}.png`, blob)
    }

    const content = await zip.generateAsync({ type: 'blob' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(content)
    link.download = 'linkedin-carousel.zip'
    link.click()
  }

  const downloadPdf = async () => {
    const currentSlides = getCurrentSlides()
    if (currentSlides.length === 0) return

    const pdfDoc = await PDFDocument.create()

    for (let i = 0; i < currentSlides.length; i++) {
      const slideUrl = getSlideUrl(currentSlides[i], i)
      const response = await fetch(slideUrl)
      const imageBytes = await response.arrayBuffer()
      const image = await pdfDoc.embedPng(imageBytes)
      const page = pdfDoc.addPage([image.width, image.height])
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      })
    }

    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'linkedin-carousel.pdf'
    link.click()
  }

  const downloadSingleSlide = async (slide: CarouselSlide, index: number) => {
    const slideUrl = getSlideUrl(slide, index)
    const response = await fetch(slideUrl)
    const blob = await response.blob()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `slide-${index + 1}.png`
    link.click()
  }

  // Initialize slides on first render if empty (manual mode)
  if (slides.length === 0 && mode === 'manual') {
    initializeSlides()
  }

  const currentSlides = getCurrentSlides()

  return (
    <main className="min-h-screen bg-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 text-white">
            LinkedIn Carousel Generator
          </h1>
          <p className="text-lg text-white">
            Erstelle LinkedIn Carousels aus Blog-Posts oder mit eigenem Text
          </p>
        </div>

        {/* Input Section */}
        <div className="backdrop-blur rounded-2xl p-8 shadow-xl mb-8 bg-slate-800/80">
          {/* Mode Selector */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2 text-white">
              Modus
            </label>
            <div className="flex gap-3">
              <button
                onClick={() => { setMode('ai'); setShowPreview(false); }}
                className={`px-6 py-3 rounded-xl font-medium transition-all ${
                  mode === 'ai'
                    ? 'bg-cyan-500 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                KI-generiert
              </button>
              <button
                onClick={() => { setMode('manual'); setShowPreview(false); initializeSlides(); }}
                className={`px-6 py-3 rounded-xl font-medium transition-all ${
                  mode === 'manual'
                    ? 'bg-cyan-500 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                Manuell
              </button>
              <button
                onClick={() => { setMode('deluxe'); setShowPreview(false); setSlides([]); }}
                className={`px-6 py-3 rounded-xl font-medium transition-all ${
                  mode === 'deluxe'
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                DeLuxe
              </button>
            </div>
          </div>

          {/* Slide Count Selector - For AI and DeLuxe mode */}
          {(mode === 'ai' || mode === 'deluxe') && (
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2 text-white">
                Anzahl Slides
              </label>
              <div className="flex gap-2">
                {[5, 6, 7, 8, 9, 10].map((count) => (
                  <button
                    key={count}
                    onClick={() => handleSlideCountChange(count)}
                    className={`w-12 h-12 rounded-xl font-medium transition-all ${
                      slideCount === count
                        ? 'bg-cyan-500 text-white'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Author Settings (for CTA slide) */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Autor Name
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="z.B. Michi Mauch"
                className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-white">
                Avatar URL
              </label>
              <input
                type="url"
                value={authorAvatar}
                onChange={(e) => setAuthorAvatar(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* AI Mode UI */}
          {mode === 'ai' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-white">
                  Blog-Post URL
                </label>
                <div className="flex gap-4">
                  <input
                    type="url"
                    value={blogUrl}
                    onChange={(e) => setBlogUrl(e.target.value)}
                    placeholder="https://netnode.ch/blog/..."
                    className="flex-1 px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                  />
                  <button
                    onClick={generateFromUrl}
                    disabled={loading}
                    className="px-8 py-3 font-semibold rounded-xl transition-colors bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 text-white"
                  >
                    {loading ? 'Generiere...' : 'Generieren'}
                  </button>
                </div>
                {error && (
                  <p className="mt-3 text-red-500 text-sm">{error}</p>
                )}
              </div>

              {/* Loading State */}
              {loading && (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-t-transparent border-cyan-500"></div>
                  <p className="mt-4 text-white">
                    KI generiert dein Carousel...
                  </p>
                </div>
              )}
            </div>
          )}

          {/* DeLuxe Mode UI */}
          {mode === 'deluxe' && (
            <div className="space-y-6">
              {/* Prompt Input */}
              <div>
                <label className="block text-sm font-medium mb-2 text-white">
                  Prompt (Was soll das Carousel behandeln?)
                </label>
                <textarea
                  value={deluxePrompt}
                  onChange={(e) => setDeluxePrompt(e.target.value)}
                  placeholder="z.B. Erstelle ein Carousel über die 5 wichtigsten Trends im Web Development 2025..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Website URL */}
              <div>
                <label className="block text-sm font-medium mb-2 text-white">
                  Website URL (wird auf allen Slides angezeigt)
                </label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="netnode.ch"
                  className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Generate Button */}
              <button
                onClick={generateFromPrompt}
                disabled={loading || !deluxePrompt.trim()}
                className="w-full px-8 py-4 font-semibold rounded-xl transition-colors bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-slate-600 disabled:to-slate-600 text-white"
              >
                {loading ? 'Generiere...' : 'Slides generieren'}
              </button>

              {error && (
                <p className="text-red-500 text-sm">{error}</p>
              )}

              {/* Loading State */}
              {loading && (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-t-transparent border-purple-500"></div>
                  <p className="mt-4 text-white">
                    KI generiert dein Carousel...
                  </p>
                </div>
              )}

              {/* Generated Slides - Editable like Manual Mode */}
              {slides.length > 0 && !loading && (
                <>
                  <hr className="border-slate-600 my-6" />
                  <h3 className="text-lg font-semibold text-purple-400">Generierte Slides bearbeiten:</h3>
                  {slides.map((slide, index) => (
                    <div key={index} className="p-4 rounded-xl bg-slate-700/50 border border-slate-600">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-purple-400">
                          Slide {index + 1} - {slide.type === 'title' ? 'Titel' : slide.type === 'cta' ? 'CTA' : 'Content'}
                        </h3>
                        {/* Remove button for content slides */}
                        {slide.type === 'content' && slides.filter(s => s.type === 'content').length > 1 && (
                          <button
                            onClick={() => removeSlide(index)}
                            className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                            title="Slide entfernen"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {slide.type === 'title' && (
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Haupttitel
                            </label>
                            <input
                              type="text"
                              value={slide.title || ''}
                              onChange={(e) => updateSlide(index, { title: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Untertitel
                            </label>
                            <input
                              type="text"
                              value={slide.subtitle || ''}
                              onChange={(e) => updateSlide(index, { subtitle: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                        </div>
                      )}

                      {slide.type === 'content' && (
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Slide-Titel
                            </label>
                            <input
                              type="text"
                              value={slide.title || ''}
                              onChange={(e) => updateSlide(index, { title: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Text
                            </label>
                            <textarea
                              value={slide.text || ''}
                              onChange={(e) => updateSlide(index, { text: e.target.value })}
                              rows={3}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                          {/* Options: Background, Icon, Border */}
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <label className="block text-sm font-medium mb-2 text-white">
                                Hintergrund
                              </label>
                              <select
                                value={slide.background || 'dark'}
                                onChange={(e) => updateSlide(index, { background: e.target.value as 'dark' | 'light' })}
                                className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              >
                                <option value="dark">Dunkel</option>
                                <option value="light">Hell</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2 text-white">
                                Icon
                              </label>
                              <select
                                value={slide.icon || ''}
                                onChange={(e) => updateSlide(index, { icon: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              >
                                {AVAILABLE_ICONS.map((icon) => (
                                  <option key={icon.id} value={icon.id}>{icon.label}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-2 text-white">
                                Rahmen
                              </label>
                              <select
                                value={slide.showBorder !== false ? 'true' : 'false'}
                                onChange={(e) => updateSlide(index, { showBorder: e.target.value === 'true' })}
                                className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              >
                                <option value="true">Mit Rahmen</option>
                                <option value="false">Ohne Rahmen</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {slide.type === 'cta' && (
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              CTA Headline
                            </label>
                            <input
                              type="text"
                              value={ctaData.headline}
                              onChange={(e) => setCtaData({ ...ctaData, headline: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              CTA Subtext
                            </label>
                            <input
                              type="text"
                              value={ctaData.subtext}
                              onChange={(e) => setCtaData({ ...ctaData, subtext: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Add Slide Button */}
                  {slides.length > 0 && (
                    <div className="flex justify-center">
                      <button
                        onClick={addSlide}
                        className="px-6 py-3 rounded-xl font-medium transition-colors bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30"
                      >
                        + Content Slide hinzufügen
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Manual Mode UI */}
          {mode === 'manual' && (
            <div className="space-y-4">
              {/* Website URL */}
              <div>
                <label className="block text-sm font-medium mb-1 text-white">
                  Website URL
                </label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="netnode.ch"
                  className="w-full px-3 py-2 rounded-lg border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Title Slide */}
              {slides.filter(s => s.type === 'title').map((slide, _) => {
                const index = slides.findIndex(s => s === slide)
                return (
                  <div key={index} className="p-3 rounded-xl bg-slate-700/50 border border-slate-600">
                    <h3 className="text-sm font-semibold text-cyan-400 mb-2">Titel-Slide</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={slide.title || ''}
                        onChange={(e) => updateSlide(index, { title: e.target.value })}
                        placeholder="Haupttitel"
                        className="px-3 py-2 rounded-lg border outline-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                      />
                      <input
                        type="text"
                        value={slide.subtitle || ''}
                        onChange={(e) => updateSlide(index, { subtitle: e.target.value })}
                        placeholder="Untertitel"
                        className="px-3 py-2 rounded-lg border outline-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                      />
                    </div>
                  </div>
                )
              })}

              {/* Content Slides Grid */}
              <div className="grid grid-cols-2 gap-3">
                {slides.filter(s => s.type === 'content').map((slide) => {
                  const index = slides.findIndex(s => s === slide)
                  const contentIndex = slides.filter(s => s.type === 'content').findIndex(s => s === slide)
                  return (
                    <div key={index} className="p-3 rounded-xl bg-slate-700/50 border border-slate-600">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="text-sm font-semibold text-cyan-400">Content {contentIndex + 1}</h3>
                        {slides.filter(s => s.type === 'content').length > 1 && (
                          <button
                            onClick={() => removeSlide(index)}
                            className="p-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                            title="Entfernen"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={slide.title || ''}
                          onChange={(e) => updateSlide(index, { title: e.target.value })}
                          placeholder="Titel"
                          className="w-full px-3 py-2 rounded-lg border outline-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                        />
                        <textarea
                          value={slide.text || ''}
                          onChange={(e) => updateSlide(index, { text: e.target.value })}
                          placeholder="Beschreibung"
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border outline-none resize-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                        />
                        <div className="flex gap-2">
                          <select
                            value={slide.background || 'dark'}
                            onChange={(e) => updateSlide(index, { background: e.target.value as 'dark' | 'light' })}
                            className="flex-1 px-2 py-1 rounded border outline-none bg-slate-700 border-slate-600 text-white text-xs"
                          >
                            <option value="dark">Dunkel</option>
                            <option value="light">Hell</option>
                          </select>
                          <select
                            value={slide.icon || ''}
                            onChange={(e) => updateSlide(index, { icon: e.target.value })}
                            className="flex-1 px-2 py-1 rounded border outline-none bg-slate-700 border-slate-600 text-white text-xs"
                          >
                            {AVAILABLE_ICONS.map((icon) => (
                              <option key={icon.id} value={icon.id}>{icon.label}</option>
                            ))}
                          </select>
                          <select
                            value={slide.showBorder !== false ? 'true' : 'false'}
                            onChange={(e) => updateSlide(index, { showBorder: e.target.value === 'true' })}
                            className="flex-1 px-2 py-1 rounded border outline-none bg-slate-700 border-slate-600 text-white text-xs"
                          >
                            <option value="true">Rahmen</option>
                            <option value="false">Kein Rahmen</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {/* Add Slide Button in Grid */}
                {slides.length < 10 && (
                  <button
                    onClick={addSlide}
                    className="p-3 rounded-xl border-2 border-dashed border-slate-600 text-slate-400 hover:border-cyan-500 hover:text-cyan-400 transition-colors flex items-center justify-center gap-1 min-h-[140px]"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-sm">Hinzufügen</span>
                  </button>
                )}
              </div>

              {/* CTA Slide */}
              {slides.filter(s => s.type === 'cta').map((slide, _) => {
                const index = slides.findIndex(s => s === slide)
                return (
                  <div key={index} className="p-3 rounded-xl bg-slate-700/50 border border-slate-600">
                    <h3 className="text-sm font-semibold text-cyan-400 mb-2">CTA-Slide</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={ctaData.headline}
                        onChange={(e) => setCtaData({ ...ctaData, headline: e.target.value })}
                        placeholder="Headline"
                        className="px-3 py-2 rounded-lg border outline-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                      />
                      <input
                        type="text"
                        value={ctaData.subtext}
                        onChange={(e) => setCtaData({ ...ctaData, subtext: e.target.value })}
                        placeholder="Subtext"
                        className="px-3 py-2 rounded-lg border outline-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 text-sm"
                      />
                    </div>
                  </div>
                )
              })}

              {/* Generate Preview Button */}
              <button
                onClick={generatePreview}
                className="w-full px-6 py-3 font-semibold rounded-xl transition-colors bg-cyan-500 hover:bg-cyan-600 text-white"
              >
                Preview generieren
              </button>
            </div>
          )}
        </div>

        {/* Preview Section */}
        {showPreview && currentSlides.length > 0 && (
          <div className="space-y-8">
            {/* Download Buttons */}
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">
                Preview ({currentSlides.length} Slides)
              </h2>
              <div className="flex gap-3">
                <button
                  onClick={downloadPdf}
                  className="px-6 py-3 font-semibold rounded-xl transition-colors flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Als PDF
                </button>
                <button
                  onClick={downloadZip}
                  className="px-6 py-3 font-semibold rounded-xl transition-colors flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Als ZIP
                </button>
              </div>
            </div>

            {/* Slides Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentSlides.map((slide, index) => (
                <div key={index} className="rounded-2xl shadow-lg overflow-hidden bg-slate-800">
                  <div
                    className="relative aspect-square cursor-pointer group"
                    onClick={() => mode === 'ai' && setEditingAiSlide(index)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getSlideUrl(slide, index)}
                      alt={`Slide ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {mode === 'ai' && (
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white font-medium">Bearbeiten</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex justify-between items-center">
                    <span className="text-sm text-slate-400">
                      Slide {index + 1} - {slide.type}
                    </span>
                    <button
                      onClick={() => downloadSingleSlide(slide, index)}
                      className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Slide Edit Modal */}
        {editingAiSlide !== null && aiCarousel && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">
                  Slide {editingAiSlide + 1} bearbeiten
                </h3>
                <button
                  onClick={() => setEditingAiSlide(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {(() => {
                const slide = aiCarousel.slides[editingAiSlide]
                if (!slide) return null

                if (slide.type === 'title') {
                  return (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Titel
                        </label>
                        <input
                          type="text"
                          value={slide.title || ''}
                          onChange={(e) => updateAiSlide(editingAiSlide, { title: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Untertitel
                        </label>
                        <input
                          type="text"
                          value={slide.subtitle || ''}
                          onChange={(e) => updateAiSlide(editingAiSlide, { subtitle: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )
                }

                if (slide.type === 'content') {
                  return (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Text
                        </label>
                        <textarea
                          value={slide.text || ''}
                          onChange={(e) => updateAiSlide(editingAiSlide, { text: e.target.value })}
                          rows={4}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-colors resize-none bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                        />
                      </div>
                      {/* Options: Background and Border */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-white">
                            Hintergrund
                          </label>
                          <select
                            value={slide.background || 'dark'}
                            onChange={(e) => updateAiSlide(editingAiSlide, { background: e.target.value as 'dark' | 'light' })}
                            className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                          >
                            <option value="dark">Dunkel</option>
                            <option value="light">Hell</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2 text-white">
                            Rahmen
                          </label>
                          <select
                            value={slide.showBorder !== false ? 'true' : 'false'}
                            onChange={(e) => updateAiSlide(editingAiSlide, { showBorder: e.target.value === 'true' })}
                            className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                          >
                            <option value="true">Mit Rahmen</option>
                            <option value="false">Ohne Rahmen</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )
                }

                if (slide.type === 'cta') {
                  return (
                    <div className="space-y-4">
                      <p className="text-slate-400 text-sm">
                        Der CTA-Slide wird automatisch basierend auf dem Content-Typ generiert.
                      </p>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          CTA Headline
                        </label>
                        <input
                          type="text"
                          value={aiCarousel.ctaHeadline || ''}
                          onChange={(e) => setAiCarousel({ ...aiCarousel, ctaHeadline: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-colors bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )
                }

                return null
              })()}

              <div className="mt-6">
                <button
                  onClick={() => setEditingAiSlide(null)}
                  className="w-full px-6 py-3 font-semibold rounded-xl transition-colors bg-cyan-500 hover:bg-cyan-600 text-white"
                >
                  Fertig
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
