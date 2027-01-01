# translations Specification

## Purpose

Load one flat JSON file for each locale at build time and give the text of a key in the locale of the request with `t()`. The capability covers the translations folder, the file checks, the missing key warnings, the placeholders and the reload in dev.

## Requirements

### Requirement: Translations folder

The `translations` option SHALL accept a string, which is the folder, or an object with the optional fields `directory` and `strict`. Without a folder, the integration SHALL use the `translations` folder in the Astro `srcDir`, and the site SHALL have no translations when that folder does not exist. A relative folder SHALL start at the project root. The integration SHALL throw when the folder of the option does not exist.

#### Scenario: Default folder
- **WHEN** the config has no `translations` option and `src/translations` exists
- **THEN** the integration loads the files from `src/translations`

#### Scenario: No default folder
- **WHEN** the config has no `translations` option and `src/translations` does not exist
- **THEN** the site has no translations, and the integration logs no warning

#### Scenario: Relative option
- **WHEN** the option is `./src/translations` and the Astro command runs in another folder
- **THEN** the integration reads the folder from the project root

#### Scenario: Object option
- **WHEN** the option is `{ directory: "./locales", strict: false }`
- **THEN** the integration reads the folder `./locales`, and `t()` accepts any string

#### Scenario: Object option without a folder
- **WHEN** the option is `{ strict: false }`
- **THEN** the integration uses the default folder

#### Scenario: Missing folder of the option
- **WHEN** the option is `./locales` and the folder does not exist
- **THEN** the integration throws "The translations folder <path> does not exist."

### Requirement: Translation files

The integration SHALL load `<code>.json` for each locale. It SHALL throw for a missing file, for invalid JSON, for data that is not one JSON object, and for a value that is not a string. A nested object SHALL be an error that tells the user to use flat keys.

#### Scenario: Missing file
- **WHEN** `fi.json` does not exist
- **THEN** the integration throws "Missing translation file: <path>"

#### Scenario: Invalid JSON
- **WHEN** a file contains `{`
- **THEN** the integration throws "Invalid JSON in <path>: <message>"

#### Scenario: Nested object
- **WHEN** a file contains `{"nav": {"home": "Home"}}`
- **THEN** the integration throws an error that says each value must be a string, and that tells the user to use flat keys such as `"nav.title"`

### Requirement: Missing key warnings

The integration SHALL warn about each key of the default locale file that another locale file does not have. The warnings SHALL not stop the build.

#### Scenario: Missing key
- **WHEN** `en.json` has `nav.about` and `fi.json` does not have it
- **THEN** the integration logs the warning `Missing translation key "nav.about" in fi.json`

### Requirement: Text of a key

`t(key, values)` SHALL return the text of the key in the locale of the request. For a missing key, it SHALL log an error and return the key name. It SHALL use only the own keys of the file. When the site has no translations, `t()` SHALL throw when it runs.

#### Scenario: Current locale
- **WHEN** a page at `/fi/about` calls `t("nav.home")`
- **THEN** the result is the text of `nav.home` in `fi.json`

#### Scenario: Missing key
- **WHEN** a page at `/fi/about` calls `t("nav.contact")` and `fi.json` does not have it
- **THEN** the result is `nav.contact`, and the console gets `@mannisto/astro-i18n Missing translation key "nav.contact" in fi.json`

#### Scenario: Inherited object key
- **WHEN** a page calls `t("constructor")`
- **THEN** the result is `constructor`

#### Scenario: No translations
- **WHEN** the site has no translations and a page calls `t("title")`
- **THEN** `t()` throws an error that tells how to add translations

### Requirement: Placeholders

`t()` SHALL replace each `{{name}}` placeholder, with optional spaces inside the braces, with the string form of the value of that name. A placeholder without a value SHALL stay in the text, and the console SHALL get an error. A value without a placeholder SHALL have no effect.

#### Scenario: Values
- **WHEN** the text is `Tervetuloa {{user}}, sinulla on {{count}} viestiä` and the values are `{ user: "Ere", count: 3 }`
- **THEN** the result is `Tervetuloa Ere, sinulla on 3 viestiä`

#### Scenario: Missing value
- **WHEN** the text has `{{ count }}` and the values have no `count`
- **THEN** the result keeps `{{ count }}`, and the console gets `Missing value "count" for translation key "welcome"`

### Requirement: Translations only on the server

The virtual module SHALL give the translations only to the server build. The browser build SHALL get an empty translations object and a configuration without the translations path.

#### Scenario: Browser script
- **WHEN** a `<script>` imports `@mannisto/astro-i18n/runtime` or `@mannisto/astro-i18n/client`
- **THEN** the browser bundle contains no translation text

### Requirement: Reload in dev

In dev, the integration SHALL watch the translations folder. When a JSON file in that folder changes, is added or is removed, it SHALL load and check the files again, update the virtual module and send a full reload. Invalid data SHALL keep the last valid translations and log an error. A change in another file SHALL have no effect.

#### Scenario: Changed file
- **WHEN** `en.json` changes to `{"title":"Start"}`
- **THEN** the virtual module has the new text and the browser reloads

#### Scenario: Invalid JSON in dev
- **WHEN** `en.json` changes to `{`
- **THEN** the integration logs "Failed to reload translations: ..." and keeps the last valid translations

#### Scenario: Other file
- **WHEN** `translations/notes.txt` or `src/data.json` changes
- **THEN** the translations and the page stay the same
