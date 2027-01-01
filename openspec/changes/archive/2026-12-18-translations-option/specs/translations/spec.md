## MODIFIED Requirements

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
