declare namespace MannistoAstroI18n {
  interface Register {
    strictKeys: true
    localeCode: "en" | "fi"
    translationKey: "hello" | "items" | "items.one" | "items.other" | "nav.home"
    translationValues: {
      hello: { name: string | number }
      items: { count: number; place: string | number }
      "items.one": { count: string | number }
      "items.other": { count: string | number; place: string | number }
      "nav.home": {}
    }
  }
}
