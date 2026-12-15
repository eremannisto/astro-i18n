import { defineConfig } from "vite-plus"

export default defineConfig({
  fmt: {
    semi: false,
    printWidth: 100,
    trailingComma: "es5",
    sortImports: { newlinesBetween: false, partitionByNewline: true },
    astro: true,
    sortPackageJson: false,
    ignorePatterns: ["dist", ".github", "**/*.md", "pnpm-lock.yaml"],
  },
  lint: {
    ignorePatterns: ["dist"],
    plugins: ["eslint", "typescript", "unicorn", "oxc", "import", "promise", "jsdoc"],
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
    },
    rules: {
      "id-length": ["error", { min: 2, exceptions: ["_", "x", "y", "t"] }],
      "id-denylist": [
        "error",
        "arr",
        "btn",
        "cb",
        "ctx",
        "curr",
        "e",
        "el",
        "elem",
        "err",
        "ev",
        "evt",
        "idx",
        "len",
        "msg",
        "num",
        "obj",
        "opts",
        "prev",
        "str",
        "tmp",
        "val",
      ],
      "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],
      "oxc/no-map-spread": "off",
      "unicorn/no-array-reverse": "off",
      "unicorn/no-array-sort": "off",
    },
    overrides: [
      {
        // The unit tests give the hooks and the middleware a part of the Astro context
        files: ["tests/unit/**"],
        rules: { "typescript/no-unsafe-type-assertion": "off" },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
})
