# Changelog

## [2.0.0] - 2026-12-18

### Added
- **HelpMake Activity Bar & Tree View**: Added a sidebar view displaying action buttons (`Build`, `Run Tests`, `Clean`, `New File`) and a nested folders and files tree listing all `HelpMake.txt` and `*.helpmake` files alongside their parsed `Config:` targets.
- **CLI Integration & Commands**: Added commands and inline file actions to build (`hm -b`), build individual or all configs (`--config`, `--config-all`), run tests (`--test`), check syntax (`--check`), clean (`--clean`), and scaffold a boilerplate `HelpMake.txt`.
- **Live Diagnostics (Error Squiggles)**: Added automatic validation via `hm --check` on file open and save, highlighting syntax errors and `"Did you mean?"` suggestions directly in the editor and Problems panel.
- **Autocomplete & Inline Documentation**: Added IntelliSense completion items with descriptions for all blocks (`Config`, `Dependency`, `Task`, `List`, `For`, `Set`), fields, compilers, output kinds, and platform conditionals (`win:`, `linux:`, `mac:`, etc.).
- **Extension Settings**: Added `helpmake.build_arguments` to pass custom CLI flags during builds.


### Changed
- File selection CLI flag updated to `-f=<filename>`.
- Tree view item actions now render as clean inline toolbar icons.

## [1.1.0] - 2026-10-21

### Added
- `Dependency: name { }` block highlighting, including all fields (`Git`, `Url`, `Path`, `Tag`, `Commit`, `Hash`, `Build`, `Include`, `Link`, `LinkDir`, `LinkFlags`)
- `Depends:` field highlighting
- `Set { }`, `Copy { }`, `Arguments { }` block highlighting
- `Kind:`, `Jobs:`, `PCH:` field highlighting
- Variable expansion `[[name]]` highlighting
- Config and dependency names highlighted distinctly (`Config: debug {` → `debug` as entity name)

### Changed
- Block keyword highlighting requires `{` (so `InputFiles:` inline form now uses field coloring instead of block coloring)
- Bumped to match HelpMake 11.1.0

### Fixed
- Value-after-colon highlighting (previous regex used variable-length lookbehind, which Oniguruma rejects — the values never actually highlighted)
- Broken link and typos in README

## [1.0.0] - 2026-XX-XX

### Added
- Initial release: syntax highlighting for `HelpMake.txt` and `.helpmake` files
- Comments, block keywords, field names
