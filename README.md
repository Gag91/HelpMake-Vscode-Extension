# HelpMake for Visual Studio Code

Language support, live error diagnostics, and build commands for [HelpMake](https://gag91.github.io/HelpMake).

## Features

- **Dedicated HelpMake Sidebar**: Access all your projects and build actions from the **HelpMake** icon on the VS Code Activity Bar.
- **Folder-Grouped Project Discovery**: Automatically discovers `HelpMake.txt` and `*.helpmake` files across your workspace, organizes them into a nested tree of folders and files, and lists all `Config:` blocks.
- **One-Click Build, Run & Test Actions**: Open files inline, build active or selected files, build & run targets, build a specific config, build all configs (`--config-all`), run tests (`--test`), validate syntax (`--check`), clean build artifacts (`--clean`) or create a new `HelpMake.txt`.
- **Live Diagnostics (Error Squiggles)**: Automatically validates your file via `hm --check` on open and save, displaying inline error squiggles and `"Did you mean?"` suggestions in the editor and Problems panel.
- **Hover Documentation & Autocomplete**: Hover over any block, field, or keyword to inspect its documentation, or use IntelliSense completions for blocks, fields, compilers, output kinds, and platform conditionals.
- **Code Snippets**: Quickly generate a `Config`, `Dependency`, `Task`, `Set`, `List`/`For`, and `PreBuild`/`PostBuild` blocks using built-in snippets.
- **Syntax Highlighting**: Highlights comments, fields, blocks, conditional prefixes, quoted strings, compiler names, `[[variables]]`, and `${loopVariables}`.
- **Empty Workspace Welcome Screen**: Provides a one-click **Create HelpMake.txt** button when opening a project without an existing configuration file.
- **Live Refresh**: Automatically updates the sidebar tree view whenever HelpMake files are created, modified, or deleted.

## Getting Started

1. Install HelpMake and ensure the `hm` executable is available on your system `PATH`.
2. Open a workspace containing `HelpMake.txt` or `*.helpmake` files (or click **Create HelpMake.txt** in the HelpMake sidebar / run **HelpMake: New File** from the Command Palette to generate a starter file).
3. Click the **HelpMake** icon on the Activity Bar to browse projects and configurations, use the header toolbar icons, or click the Play button in the top-right editor toolbar to build the active file.
4. Build, test, and validation output appears in the **HelpMake** Output channel.

## Commands & Actions

| Command / Action | CLI Equivalent | Description |
| --- | --- | --- |
| **HelpMake: Build** (`helpmake.build`) | `hm -b -f="<file>"` | Builds the currently active HelpMake file |
| **Build File** (`helpmake.run`) | `hm -b -f="<file>"` | Builds the selected HelpMake file from the sidebar |
| **Build and Run** (`helpmake.buildAndRun`) | `hm -b -f="<file>" -r` | Builds and executes the selected HelpMake file |
| **Build Configuration** (`helpmake.buildConfig`) | `hm -b -f="<file>" --config "<name>"` | Builds a specific `Config:` target selected in the sidebar |
| **Build All Configs** (`helpmake.buildAllInFile`) | `hm -b -f="<file>" --config-all` | Builds every configuration defined in the selected file |
| **Run Tests** (`helpmake.test` / `helpmake.testFile`) | `hm --test` / `hm --test -f="<file>"` | Runs configs marked `Test: true` across the workspace or in a specific file |
| **Check File** (`helpmake.check`) | `hm --check -f="<file>"` | Validates syntax and configuration blocks in the selected file |
| **Open File** (`helpmake.openFile`) | — | Opens the selected HelpMake file directly from the sidebar tree |
| **HelpMake: Clean** (`helpmake.clean`) | `hm --clean` | Cleans build artifacts in the workspace root |
| **HelpMake: New File** (`helpmake.new_file`) | — | Creates and opens a starter `HelpMake.txt` in the workspace root |

## Extension Settings

Configure HelpMake in your VS Code `settings.json`:

| Setting | Type | Default | Description |
| --- | --- | --- | --- |
| `helpmake.build_arguments` | `string[]` | `[]` | Extra CLI arguments passed to `hm` when building (e.g., `["--debug", "--verbose"]`). |

## License
This program is licensed under the MIT License. See [LICENSE](LICENSE) for details.
