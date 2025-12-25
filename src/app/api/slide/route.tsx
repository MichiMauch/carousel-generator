import { ImageResponse } from '@vercel/og'
import { NextRequest } from 'next/server'
import { getTheme, Theme } from '@/lib/themes'

export const runtime = 'edge'

type SlideType = 'title' | 'content' | 'cta'

// Helper to get the base URL for local assets
function getBaseUrl(request: NextRequest): string {
  const host = request.headers.get('host') || 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}

// Get decoration image for a slide number
function getDecorationUrl(theme: Theme, slideNumber: number, baseUrl: string): string | null {
  if (!theme.decorations || theme.decorations.images.length === 0) return null

  const index = (slideNumber - 1) % theme.decorations.images.length
  const path = theme.decorations.images[index]
  return path.startsWith('http') ? path : `${baseUrl}${path}`
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const type = (searchParams.get('type') || 'content') as SlideType
  const title = searchParams.get('title') || ''
  const subtitle = searchParams.get('subtitle') || ''
  const text = searchParams.get('text') || ''
  const slideNumber = parseInt(searchParams.get('number') || '1', 10)
  const url = searchParams.get('url') || 'netnode.ch'
  const authorName = searchParams.get('authorName') || ''
  const authorAvatar = searchParams.get('authorAvatar') || ''
  const ctaHeadline = searchParams.get('ctaHeadline') || ''
  const ctaSubtext = searchParams.get('ctaSubtext') || ''
  const isManualMode = searchParams.get('manual') === 'true'
  const background = (searchParams.get('background') || 'dark') as 'dark' | 'light'
  const icon = searchParams.get('icon') || ''
  const showBorder = searchParams.get('showBorder') !== 'false'

  const theme = getTheme()
  const baseUrl = getBaseUrl(request)

  if (type === 'title') {
    return renderTitleSlide(title, subtitle, theme, slideNumber, baseUrl)
  } else if (type === 'cta') {
    return renderCTASlide(ctaHeadline, url, authorName, authorAvatar, theme, slideNumber, baseUrl)
  } else {
    // For manual/AI mode with options: title + description layout with background/icon/border
    // For legacy mode without options: centered text only
    if (isManualMode) {
      return renderContentSlideWithTitle(title, text, slideNumber, theme, baseUrl, background, icon, showBorder)
    } else {
      return renderContentSlide(text || title, slideNumber, theme, baseUrl)
    }
  }
}

// ============================================
// Title Slide
// ============================================

function renderTitleSlide(
  title: string,
  subtitle: string,
  theme: Theme,
  slideNumber: number,
  baseUrl: string
) {
  const logoUrl = theme.logoUrl.startsWith('http') ? theme.logoUrl : `${baseUrl}${theme.logoUrl}`
  const decoUrl = getDecorationUrl(theme, slideNumber, baseUrl)

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: theme.colors.background,
          padding: 0,
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Border Container */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            border: theme.border || 'none',
            padding: 50,
            boxSizing: 'border-box',
          }}
        >
          {/* Logo */}
          <div style={{ display: 'flex', marginBottom: 20 }}>
            <img
              src={logoUrl}
              width={theme.logoWidth}
              height={theme.logoHeight}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* Title Content */}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center' }}>
            <span
              style={{
                fontSize: 84,
                fontWeight: 'bold',
                color: theme.colors.textPrimary,
                lineHeight: 1.2,
                marginBottom: subtitle ? 24 : 0,
              }}
            >
              {title}
            </span>
            {subtitle && (
              <span
                style={{
                  fontSize: 42,
                  color: theme.colors.textPrimary,
                  lineHeight: 1.4,
                }}
              >
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Decoration - Top Right */}
        {decoUrl && (
          <img
            src={decoUrl}
            width={theme.decorations?.width || 200}
            height={theme.decorations?.height || 200}
            style={{
              position: 'absolute',
              top: 50,
              right: 50,
            }}
          />
        )}
      </div>
    ),
    { width: theme.slideWidth, height: theme.slideHeight }
  )
}

// ============================================
// Content Slide (Centered Text - AI Mode)
// ============================================

function renderContentSlide(
  text: string,
  slideNumber: number,
  theme: Theme,
  baseUrl: string
) {
  const logoUrl = theme.logoUrl.startsWith('http') ? theme.logoUrl : `${baseUrl}${theme.logoUrl}`
  const decoUrl = getDecorationUrl(theme, slideNumber, baseUrl)

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: theme.colors.background,
          padding: 0,
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Border Container */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            border: theme.border || 'none',
            padding: 50,
            boxSizing: 'border-box',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 40 }}>
            <img
              src={logoUrl}
              width={theme.logoWidth}
              height={theme.logoHeight}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* Content - Centered */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              padding: '0 50px',
            }}
          >
            <span
              style={{
                fontSize: 84,
                fontWeight: '600',
                color: theme.colors.textPrimary,
                lineHeight: 1.4,
                textAlign: 'center',
              }}
            >
              {text}
            </span>
          </div>
        </div>

        {/* Decoration - Top Right */}
        {decoUrl && (
          <img
            src={decoUrl}
            width={theme.decorations?.width || 200}
            height={theme.decorations?.height || 200}
            style={{
              position: 'absolute',
              top: 50,
              right: 50,
            }}
          />
        )}
      </div>
    ),
    { width: theme.slideWidth, height: theme.slideHeight }
  )
}

// ============================================
// Content Slide with Title (Manual Mode)
// ============================================

function renderContentSlideWithTitle(
  slideTitle: string,
  description: string,
  slideNumber: number,
  theme: Theme,
  baseUrl: string,
  background: 'dark' | 'light' = 'dark',
  icon: string = '',
  showBorder: boolean = true
) {
  const logoUrl = theme.logoUrl.startsWith('http') ? theme.logoUrl : `${baseUrl}${theme.logoUrl}`
  const iconUrl = icon ? `${baseUrl}/static/netnode/icons/${icon}.svg` : null

  // Colors based on background
  const isLight = background === 'light'
  const bgColor = isLight ? '#ffffff' : theme.colors.background
  const textPrimary = isLight ? '#1e293b' : theme.colors.textPrimary
  const textSecondary = isLight ? '#475569' : theme.colors.textSecondary
  const borderStyle = showBorder ? '16px solid #4db8ff' : 'none'

  // If no title, use description as main text (for AI-generated slides)
  const mainText = slideTitle || description
  const subText = slideTitle ? description : ''

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: bgColor,
          padding: 0,
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Border Container */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            border: borderStyle,
            padding: 50,
            boxSizing: 'border-box',
          }}
        >
          {/* Header with Logo and optional Icon */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: iconUrl ? 'space-between' : 'flex-end', marginBottom: 20 }}>
            {/* Icon on left (only if present) */}
            {iconUrl && (
              <img
                src={iconUrl}
                width={120}
                height={120}
              />
            )}
            {/* Logo on right */}
            <img
              src={logoUrl}
              width={theme.logoWidth}
              height={theme.logoHeight}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* Content */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontSize: 84,
                fontWeight: 'bold',
                color: textPrimary,
                lineHeight: 1.2,
                marginBottom: subText ? 32 : 0,
              }}
            >
              {mainText}
            </span>
            {subText && (
              <span
                style={{
                  fontSize: 48,
                  color: textSecondary,
                  lineHeight: 1.5,
                }}
              >
                {subText}
              </span>
            )}
          </div>
        </div>
        {/* No decoration for content slides */}
      </div>
    ),
    { width: theme.slideWidth, height: theme.slideHeight }
  )
}

// ============================================
// CTA Slide (with Button and Logo)
// ============================================

function renderCTASlide(
  headline: string,
  url: string,
  authorName: string,
  authorAvatar: string,
  theme: Theme,
  slideNumber: number,
  baseUrl: string
) {
  const logoUrl = theme.logoUrl.startsWith('http') ? theme.logoUrl : `${baseUrl}${theme.logoUrl}`
  const decoUrl = getDecorationUrl(theme, slideNumber, baseUrl)
  const displayHeadline = headline || theme.ctaHeadline

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: theme.colors.background,
          padding: 0,
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Border Container */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            border: theme.border || 'none',
            padding: 50,
            boxSizing: 'border-box',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {/* Big Logo */}
          <img
            src={logoUrl}
            width={theme.logoWidth * 2.5}
            height={theme.logoHeight * 2.5}
            style={{ marginBottom: 50, objectFit: 'contain' }}
          />

          {/* CTA Button */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: '#4db8ff',
              padding: '32px 64px',
              borderRadius: 16,
              marginBottom: 30,
            }}
          >
            <span style={{ fontSize: 84, fontWeight: 'bold', color: '#ffffff', textAlign: 'center' }}>
              {displayHeadline}
            </span>
            <span style={{ fontSize: 36, color: '#ffffff', marginTop: 16, textAlign: 'center' }}>
              {url}
            </span>
          </div>

          {/* Author Section */}
          {authorName && (
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 20 }}>
              {authorAvatar && (
                <img
                  src={authorAvatar}
                  width={80}
                  height={80}
                  style={{ borderRadius: 40, marginRight: 20 }}
                />
              )}
              <span
                style={{
                  fontSize: 32,
                  color: theme.colors.accent,
                  fontWeight: '500',
                }}
              >
                {authorName}
              </span>
            </div>
          )}

          {/* Follow Text */}
          <span
            style={{
              fontSize: 28,
              color: theme.colors.textSecondary,
              textAlign: 'center',
              marginTop: 30,
            }}
          >
            {theme.ctaText}
          </span>
        </div>

        {/* Decoration - Top Right */}
        {decoUrl && (
          <img
            src={decoUrl}
            width={theme.decorations?.width || 200}
            height={theme.decorations?.height || 200}
            style={{
              position: 'absolute',
              top: 50,
              right: 50,
            }}
          />
        )}
      </div>
    ),
    { width: theme.slideWidth, height: theme.slideHeight }
  )
}
