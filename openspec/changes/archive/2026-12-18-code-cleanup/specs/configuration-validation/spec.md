## MODIFIED Requirements

### Requirement: Warnings

The integration SHALL warn when the Astro config has its own `i18n` key. It SHALL not stop the build for this warning. It SHALL not warn about the `ignore` option, which version 3 removed.

#### Scenario: Built-in i18n of Astro
- **WHEN** the Astro config has an `i18n` key
- **THEN** the integration warns "Astro's built-in i18n is configured. Remove the i18n key from astro.config to avoid conflicts."

#### Scenario: Removed ignore option
- **WHEN** the config has `ignore: ["/api"]`
- **THEN** the integration does not warn about it
