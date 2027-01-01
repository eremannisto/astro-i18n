export const Language = {
  /**
   * Returns true for a valid BCP 47 language tag, for example "en", "fi" or "zh-Hant-TW".
   */
  isValid(tag: string): boolean {
    try {
      Intl.getCanonicalLocales(tag)
      return true
    } catch {
      return false
    }
  },
}
