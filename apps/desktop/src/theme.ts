export type UiTheme = 'light' | 'dark'

export function applyUiTheme(theme: UiTheme) {
  const dark = theme === 'dark'
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.classList.toggle('theme-dark', dark)
  document.documentElement.dataset.theme = theme
}
