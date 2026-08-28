export type UiTheme = 'light' | 'dark'
export type PresentationTheme = 'light' | 'dark' | 'transparent'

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
