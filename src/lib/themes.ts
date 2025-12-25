export interface Theme {
  id: string
  name: string
  logoUrl: string
  logoWidth: number
  logoHeight: number
  brandName: string
  ctaText: string
  swipeText: string
  ctaHeadline: string
  slideWidth: number
  slideHeight: number
  borderRadius?: number
  colors: {
    background: string
    cardBackground: string
    textPrimary: string
    textSecondary: string
    accent: string
    slideNumberBg: string
  }
  border?: string
  decorations?: {
    images: string[]
    position: 'top-right' | 'bottom-left' | 'bottom-right' | 'alternating'
    width: number
    height: number
    filter?: string
  }
}

export const theme: Theme = {
  id: 'netnode',
  name: 'NETNODE',
  logoUrl: 'https://netnode.nodehive.app/sites/default/files/2025-12/nn-netnode-logo-blue%402x.png',
  logoWidth: 200,
  logoHeight: 50,
  brandName: 'NETNODE',
  ctaText: 'Folge für mehr Tech Content',
  swipeText: 'Nach links wischen →',
  ctaHeadline: 'Lies den ganzen Artikel',
  slideWidth: 1080,
  slideHeight: 1080,
  border: '16px solid #4db8ff',
  colors: {
    background: '#0f172a',
    cardBackground: 'transparent',
    textPrimary: '#ffffff',
    textSecondary: '#ffffff',
    accent: '#4db8ff',
    slideNumberBg: 'rgba(77, 184, 255, 0.2)',
  },
  decorations: {
    images: [
      '/static/netnode/illu1.svg',
      '/static/netnode/illu2.svg',
      '/static/netnode/illu3.svg',
    ],
    position: 'top-right',
    width: 200,
    height: 200,
  },
}

export const getTheme = (): Theme => theme
