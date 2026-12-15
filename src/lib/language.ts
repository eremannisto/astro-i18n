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

  /**
   * Returns the tag for the `Intl` APIs, or undefined for a tag that is not valid.
   * `Intl` then uses the language of the runtime, and does not throw.
   */
  forIntl(tag: string): string | undefined {
    return Language.isValid(tag) ? tag : undefined
  },
}
