/**
 * The plural forms of the Unicode CLDR, in the order of `Intl.PluralRules`.
 */
const FORMS = ["zero", "one", "two", "few", "many", "other"]

export const Plurals = {
  /**
   * Returns the plural groups of a translation file. A group is a plural only when it has
   * an "other" form: "items.one" and "items.other" make the group "items". A key such as
   * "steps.one" without "steps.other" is a normal key.
   */
  groups(record: Record<string, string>): string[] {
    return Object.keys(record)
      .filter((key) => key.endsWith(".other"))
      .map((key) => key.slice(0, -".other".length))
  },

  /**
   * Returns the plural groups that the build checks: the groups with two or more forms.
   * A group with only an "other" form, for example "category.other": "Other", can be a
   * normal key, so the build does not warn about it.
   */
  checked(record: Record<string, string>): string[] {
    return Plurals.groups(record).filter((group) => Plurals.formsOf(record, group).length > 1)
  },

  /**
   * Returns true when a key is a form of one of the plural groups, for example "items.one".
   */
  isForm(key: string, groups: string[]): boolean {
    const separator = key.lastIndexOf(".")
    return groups.includes(key.slice(0, separator)) && FORMS.includes(key.slice(separator + 1))
  },

  /**
   * Returns the plural forms that a language uses, for example ["one", "other"] for "en".
   */
  forms(language: string | undefined): string[] {
    const forms: string[] = new Intl.PluralRules(language).resolvedOptions().pluralCategories
    return FORMS.filter((form) => forms.includes(form))
  },

  /**
   * Returns the forms of a key in a translation file, for example ["one"] for "items"
   * when the file has "items.one" only.
   */
  formsOf(record: Record<string, string>, key: string): string[] {
    return FORMS.filter((form) => Object.hasOwn(record, `${key}.${form}`))
  },
}
