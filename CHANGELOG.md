# Changelog

## [2.0.0] - 2026-12-18

### Added
- **HelpMake Activity Bar & Tree View**: Added a sidebar view with header toolbar actions (`Build`, `Run Tests`, `New File`, `Clean`, `Refresh`), a welcome screen button (`Create HelpMake.txt`) for empty workspaces, and a nested folders and files tree listing all `HelpMake.txt` and `*.helpmake` files alongside their parsed `Config:` targets.
- **CLI Integration & Inline File Actions**: Added commands, inline row buttons (`Open File`, `Build File`, `Run Tests`), and right-click context menu actions (`Build All Configs`, `Build and Run`, `Check File`) to build (`hm -b`), build individual or all configs (`--config`, `--config-all`), run tests (`--test`), check syntax (`--check`), clean (`--clean`), and scaffold a boilerplate `HelpMake.txt`.
- **Live Diagnostics (Error Squiggles)**: Added automatic validation via `hm --check` on file open and save, highlighting syntax errors and `"Did you mean?"` suggestions directly in the editor and Problems panel.
- **Hover Documentation & Autocomplete**: Added mouse-hover documentation popups and IntelliSense completion items for all blocks (`Config`, `Dependency`, `Task`, `List`, `For`, `Set`), fields, compilers, output kinds, and platform conditionals (`win:`, `linux:`, `mac:`, etc.).
- **Code Snippets**: Added snippets for `config`, `dep-git`, `dep-path`, `task`, `set`, `for`, and `hooks` (`PreBuild`/`PostBuild`).
- **Extension Settings**: Added `helpmake.build_arguments` to pass custom CLI flags during builds.

### Changed
- File selection CLI flag updated to `-f=<filename>`.
- Tree view item actions organized into clean inline icons and grouped context menu sections.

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
