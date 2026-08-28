export type UiTheme = 'light' | 'dark'
export type PresentationTheme = 'light' | 'dark' | 'transparent'

export const DEFAULT_PRESENTATION_TERM_COLOR = '#111827'
export const DEFAULT_PRESENTATION_MEANING_COLOR = '#1e40af'

export function applyUiTheme(theme: UiTheme) {
  const dark = theme === 'dark'
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.dataset.uiTheme = theme
}

export function applyPresentationTheme(theme: PresentationTheme) {
  document.documentElement.classList.remove('theme-dark', 'theme-light', 'theme-transparent')
  document.documentElement.classList.add(`theme-${theme}`)
  document.documentElement.dataset.presentationTheme = theme
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function applyPresentationTextColors(
  termColor = DEFAULT_PRESENTATION_TERM_COLOR,
  meaningColor = DEFAULT_PRESENTATION_MEANING_COLOR,
) {
  document.documentElement.style.setProperty('--presentation-term-color', termColor)
  document.documentElement.style.setProperty('--presentation-meaning-color', meaningColor)
}
