import {spawn} from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const DOCS = {
    Config : {kind : "block", detail : "Build configuration block", doc : "Defines a named build target (`Config: name { ... }`)."},
    Dependency : {kind : "block", detail : "External dependency block", doc : "Declares an external library fetched via `Git`, `Url`, or local `Path`."},
    Task : {kind : "block", detail : "Cached custom task block", doc : "Runs custom shell commands when `Check:` files change to produce `Generate:` outputs."},
    List : {kind : "block", detail : "String list block", doc : "Defines a reusable list of items for `For: item in list { ... }` loops."},
    For : {kind : "block", detail : "Compile-time loop block", doc : "Iterates over a `List` and expands `${item}` inside nested blocks."},
    Set : {kind : "block", detail : "Variable assignment block", doc : "Defines `[[variable]]` values using `KEY: value` or `KEY = value`."},
    Compiler : {kind : "field", detail : "Compiler executable", doc : "Compiler to invoke (e.g. `g++`, `clang++`, `msvc`, `zig`)."},
    Version : {kind : "field", detail : "Language standard", doc : "Language standard version (e.g. `c++20`, `c++23`, `c17`)."},
    Output : {kind : "field", detail : "Output artifact path", doc : "Destination binary, archive, or shared library path."},
    Kind : {kind : "field", detail : "Target output type", doc : "Artifact kind: `executable`, `static` or `shared`."},
    Target : {kind : "field", detail : "Target triple / platform", doc : "Target platform or architecture identifier."},
    Run : {kind : "field", detail : "Run after build", doc : "If `true`, executes the built binary immediately after compilation."},
    Test : {kind : "field", detail : "Mark as test target", doc : "If `true`, includes this configuration when running `hm --test`."},
    Jobs : {kind : "field", detail : "Parallel build jobs", doc : "Number of concurrent compilation threads."},
    PCH : {kind : "field", detail : "Precompiled header", doc : "Path to header file compiled as a PCH."},
    Depends : {kind : "field", detail : "Dependencies list", doc : "Space-separated names of `Dependency:` or `Task:` blocks required before building."},
    InputFiles : {kind : "both", detail : "Source files", doc : "Source files or globs (e.g. `src/*.cpp`) to compile."},
    Includes : {kind : "both", detail : "Include directories", doc : "Header search paths (`-I`)."},
    Flags : {kind : "both", detail : "Compiler flags", doc : "Extra compiler options (e.g. `-O2 -Wall -Wextra`)."},
    Modules : {kind : "both", detail : "C++20 modules", doc : "C++ module interface units (`.ixx`, `.cppm`)."},
    Sanitize : {kind : "both", detail : "Sanitizers", doc : "Enable sanitizers such as `address`, `undefined`, `thread`, or `memory`."},
    Strip : {kind : "field", detail : "Strip debug symbols", doc : "Strips debug symbols from the final output binary when `true`."},
    Ccache : {kind : "field", detail : "Enable ccache", doc : "Wraps compiler calls with `ccache` when `true`."},
    Linker : {kind : "field", detail : "Custom linker", doc : "Linker override (e.g. `lld`, `mold`, `gold`)."},
    Link : {kind : "field", detail : "Libraries to link", doc : "Library names passed to the linker (`-l`)."},
    LinkDir : {kind : "field", detail : "Library search paths", doc : "Linker library directories (`-L`)."},
    LinkFlags : {kind : "field", detail : "Linker flags", doc : "Extra flags passed directly to the linker."},
    Git : {kind : "field", detail : "Git repository URL", doc : "Remote Git URL to clone for a `Dependency`."},
    Url : {kind : "field", detail : "Archive download URL", doc : "HTTP/HTTPS URL to download and extract."},
    Path : {kind : "field", detail : "Local dependency path", doc : "Path to an existing local dependency directory."},
    Tag : {kind : "field", detail : "Git tag", doc : "Specific Git tag to check out."},
    Commit : {kind : "field", detail : "Git commit SHA", doc : "Exact Git commit hash to check out."},
    Hash : {kind : "field", detail : "Archive checksum", doc : "Expected hash for verifying downloaded archives."},
    Build : {kind : "field", detail : "Dependency build command", doc : "Command or sub-build used to compile the dependency."},
    Check : {kind : "both", detail : "Task input dependencies", doc : "Files watched by a `Task` to decide if re-running is needed."},
    Generate : {kind : "both", detail : "Task generated outputs", doc : "Output files produced by a `Task`."},
    Copy : {kind : "both", detail : "File copy step", doc : "Copies files or assets into the output directory."},
    PreBuild : {kind : "both", detail : "Pre-build commands", doc : "Shell commands executed before compiling."},
    PostBuild : {kind : "both", detail : "Post-build commands", doc : "Shell commands executed after linking."},
    Arguments : {kind : "both", detail : "Runtime arguments", doc : "Arguments passed when `Run: true` executes the target."}
};

const COMPILERS = [ "g++", "gcc", "clang++", "clang", "msvc", "zig", "zig cc", "zig c++", "go" ];
const KINDS = [ "executable", "static", "shared" ];
const CONDITIONALS = [ "win:", "linux:", "mac:", "unix:", "x64:", "arm64:", "gcc:", "clang:", "msvc:" ];

const ansiRegex = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;
const configRegex = /^\s*Config\s*:\s*([^\s{}$]+)\s*\{/gm;

const BOILERPLATE = `
# HelpMake configuration.
# hm -b              Builds project.
# hm -b --config app Builds config 'app'
# hm --test          Builds configs marked 'Test: true'

Compiler: g++
Version: -std=c++20
Output: app

Set {
    !msvc: WARN: -Wall -Wextra
    SRC: src/**/*.cpp
    OPT: -O2
}

Includes {
    include
    .
}

Config: app {
    Output: build/app
    Version: -std=c++23
    InputFiles {
        [[SRC]]
    }
}

Config: debug {
    Output: build/debug-app
    InputFiles {
        [[SRC]]
    }  
    
    Sanitize: true
    Flags {
        [[OPT]]
    }
}
`;

const outputChannel = vscode.window.createOutputChannel('HelpMake');

async function runHelpMake(args: string[], cwd?: string) {
    await vscode.workspace.saveAll();
    outputChannel.clear();
    outputChannel.show(true);
    outputChannel.appendLine(`> hm ${args.join(' ')}\n`);

    const child = spawn('hm', args, {
        cwd,
        shell : true
    });

    const appendClean = (data: Buffer) => {
        outputChannel.append(data.toString('utf8').replace(ansiRegex, ''));
    };

    child.stdout.on('data', appendClean);
    child.stderr.on('data', appendClean);

    child.on('error', (err) => {
        outputChannel.appendLine(`\n[Failed to start hm]: ${err.message}`);
    });

    child.on('close', (code) => {
        outputChannel.appendLine(`\n[Process exited with code ${code}]`);

        if (code === 0) {
            vscode.window.showInformationMessage('HelpMake: Finished successfully!');
        } else {
            vscode.window.showErrorMessage(`HelpMake: Failed with exit code ${code}`);
        }
    });
}

function getBuildArgs(): string[] {
    const config = vscode.workspace.getConfiguration('helpmake');
    return config.get<string[]>('build_arguments', []);
}

export function activate(context: vscode.ExtensionContext) {
    const provider = new HelpMakeProvider();

    const buildCmd = vscode.commands.registerCommand('helpmake.build', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return vscode.window.showErrorMessage('Open a HelpMake file first to build.');
        }

        const filePath = editor.document.fileName;
        runHelpMake([ '-b', `-f="${filePath}"`, ...getBuildArgs() ], path.dirname(filePath));
    });

    const buildConfigCmd = vscode.commands.registerCommand('helpmake.buildConfig', (filePath: string, configName: string) => {
        runHelpMake([ '-b', `-f="${filePath}"`, `--config "${configName}"`, ...getBuildArgs() ], path.dirname(filePath));
    });

    const runCmd = vscode.commands.registerCommand('helpmake.run', (item: HelpMakeItem) => {
        if (item?.targetPath) {
            runHelpMake([ '-b', `-f="${item.targetPath}"`, ...getBuildArgs() ], path.dirname(item.targetPath));
        }
    });

    const checkFileCmd = vscode.commands.registerCommand('helpmake.check', (item: HelpMakeItem) => {
        if (item?.targetPath) {
            runHelpMake([ '--check', `-f="${item.targetPath}"` ], path.dirname(item.targetPath));
        }
    });

    const buildAllInFileCmd = vscode.commands.registerCommand('helpmake.buildAllInFile', (item: HelpMakeItem) => {
        if (item?.targetPath) {
            runHelpMake([ '-b', `-f="${item.targetPath}"`, '--config-all', ...getBuildArgs() ], path.dirname(item.targetPath));
        }
    });

    const testFileCmd = vscode.commands.registerCommand('helpmake.testFile', (item: HelpMakeItem) => {
        if (item?.targetPath) {
            runHelpMake([ '--test', `-f="${item.targetPath}"` ], path.dirname(item.targetPath));
        }
    });

    const testCmd = vscode.commands.registerCommand('helpmake.test', () => {
        const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!rootDir) {
            return vscode.window.showErrorMessage('Open a workspace folder first to run tests.');
        }

        runHelpMake([ '--test' ], rootDir);
    });

    const cleanCmd = vscode.commands.registerCommand('helpmake.clean', () => {
        const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!rootDir) {
            return vscode.window.showErrorMessage('Open a workspace folder first to clean.');
        }

        runHelpMake([ '--clean' ], rootDir);
    });

    const newFileCmd = vscode.commands.registerCommand('helpmake.new_file', async () => {
        const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!rootDir) {
            return vscode.window.showErrorMessage('Open a workspace folder first.');
        }

        const filePath = path.join(rootDir, 'HelpMake.txt');
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, BOILERPLATE, 'utf8');
        }

        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc);
        provider.refresh();
    });

    const openFileCmd = vscode.commands.registerCommand('helpmake.openFile', async (item: HelpMakeItem) => {
        if (!item?.targetPath) {
            return;
        }

        const doc = await vscode.workspace.openTextDocument(item.targetPath);
        await vscode.window.showTextDocument(doc);
    });

    const refreshCmd = vscode.commands.registerCommand('helpmake.refresh', () => provider.refresh());
    const treeView = vscode.window.registerTreeDataProvider('helpmakeView', provider);
    const watcher = vscode.workspace.createFileSystemWatcher('**/{*.helpmake,HelpMake.txt}');

    watcher.onDidChange(() => provider.refresh());
    watcher.onDidCreate(() => provider.refresh());
    watcher.onDidDelete(() => provider.refresh());

    const completionProvider = vscode.languages.registerCompletionItemProvider('helpmake', {
        provideCompletionItems() {
            const items: vscode.CompletionItem[] = [];

            for (const [name, info] of Object.entries(DOCS)) {
                const kind = info.kind === 'block' ? vscode.CompletionItemKind.Class : vscode.CompletionItemKind.Field;
                const item = new vscode.CompletionItem(name, kind);
                item.detail = info.detail;
                item.documentation = new vscode.MarkdownString(info.doc);
                items.push(item);
            }

            for (const word of [...COMPILERS, ...KINDS, ...CONDITIONALS]) {
                items.push(new vscode.CompletionItem(word, vscode.CompletionItemKind.Value));
            }
            return items;
        }
    });

    if (vscode.window.activeTextEditor) {
        runCheckDiagnostics(vscode.window.activeTextEditor.document);
    }

    const onSave = vscode.workspace.onDidSaveTextDocument((doc) => {
        runCheckDiagnostics(doc);
    });

    const onOpen = vscode.workspace.onDidOpenTextDocument((doc) => {
        runCheckDiagnostics(doc);
    });

    context.subscriptions.push(
        buildCmd,
        runCmd,
        buildConfigCmd,
        buildAllInFileCmd,
        testFileCmd,
        testCmd,
        cleanCmd,
        newFileCmd,
        refreshCmd,
        treeView,
        watcher,
        completionProvider,
        outputChannel,
        checkFileCmd,
        diagnosticCollection,
        onSave,
        onOpen,
        openFileCmd);
}

export function deactivate() {}

class HelpMakeItem extends vscode.TreeItem {
    constructor(
        label: string,
        collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: 'configsRoot'|'folder'|'file'|'config',
        public readonly targetPath?: string) {
        super(label, collapsibleState);
    }
}

class HelpMakeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem|undefined|void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: vscode.TreeItem): Promise<vscode.TreeItem[]> {
        if (!element) {
            const buildBtn = new vscode.TreeItem('Build');
            buildBtn.iconPath = new vscode.ThemeIcon('play');
            buildBtn.command = {command : 'helpmake.build', title : 'Build'};

            const testBtn = new vscode.TreeItem('Run Tests');
            testBtn.iconPath = new vscode.ThemeIcon('beaker');
            testBtn.command = {command : 'helpmake.test', title : 'Run Tests'};

            const cleanBtn = new vscode.TreeItem('Clean');
            cleanBtn.iconPath = new vscode.ThemeIcon('trash');
            cleanBtn.command = {command : 'helpmake.clean', title : 'Clean'};

            const newFileBtn = new vscode.TreeItem('New File');
            newFileBtn.iconPath = new vscode.ThemeIcon('new-file');
            newFileBtn.command = {command : 'helpmake.new_file', title : 'New File'};

            const configsGroup = new HelpMakeItem('Configs', vscode.TreeItemCollapsibleState.Expanded, 'configsRoot');
            configsGroup.iconPath = new vscode.ThemeIcon('symbol-namespace');

            return [ buildBtn, testBtn, cleanBtn, newFileBtn, configsGroup ];
        }
        if (element instanceof HelpMakeItem) {
            if (element.type === 'configsRoot') {
                return this.getPathItems();
            }

            if (element.type === 'folder' && element.targetPath) {
                return this.getFolderChildren(element.targetPath);
            }

            if (element.type === 'file' && element.targetPath) {
                return this.getFileConfigs(element.targetPath);
            }
        }
        return [];
    }

    private async getPathItems(): Promise<HelpMakeItem[]> {
        const pathItems: HelpMakeItem[] = [];
        const folders = vscode.workspace.workspaceFolders ?? [];

        for (const folder of folders) {
            const pathItem = new HelpMakeItem(folder.name, vscode.TreeItemCollapsibleState.Collapsed, 'folder', folder.uri.fsPath);
            pathItem.iconPath = new vscode.ThemeIcon('folder');
            pathItems.push(pathItem);
        }

        return pathItems;
    }

    private async getFolderChildren(dirPath: string): Promise<HelpMakeItem[]> {
        const items: HelpMakeItem[] = [];
        const pattern = new vscode.RelativePattern(dirPath, '**/{*.helpmake,HelpMake.txt}');
        const files = await vscode.workspace.findFiles(pattern, '/{node_modules,build,_deps,.git,.helpmake}/**');
        const subFolders = new Set<string>();

        for (const uri of files) {
            const fileDir = path.dirname(uri.fsPath);

            if (fileDir.toLowerCase() === dirPath.toLowerCase()) {
                const fileItem = new HelpMakeItem(path.basename(uri.fsPath), vscode.TreeItemCollapsibleState.Collapsed, 'file', uri.fsPath);

                fileItem.iconPath = new vscode.ThemeIcon('file-code');
                fileItem.contextValue = 'helpmakeFile';
                items.push(fileItem);
            } else {
                const rel = path.relative(dirPath, fileDir);
                const firstFolder = rel.split(path.sep)[0];

                if (firstFolder) {
                    subFolders.add(path.join(dirPath, firstFolder));
                }
            }
        }
        for (const subDir of Array.from(subFolders).sort()) {
            const item = new HelpMakeItem(path.basename(subDir), vscode.TreeItemCollapsibleState.Collapsed, 'folder', subDir);

            item.iconPath = new vscode.ThemeIcon('folder');
            items.push(item);
        }
        return items;
    }

    private getFileConfigs(filePath: string): HelpMakeItem[] {
        const configItems: HelpMakeItem[] = [];
        const content = fs.readFileSync(filePath, 'utf-8');

        for (const match of content.matchAll(configRegex)) {
            const configName = match[1];
            const item = new HelpMakeItem(configName, vscode.TreeItemCollapsibleState.None, 'config');

            item.iconPath = new vscode.ThemeIcon('gear');
            item.command = {
                command : 'helpmake.buildConfig',
                title : 'Build Config',
                arguments : [ filePath, configName ]
            };
            configItems.push(item);
        }
        return configItems;
    }
}

const diagnosticCollection = vscode.languages.createDiagnosticCollection('helpmake');

function runCheckDiagnostics(document: vscode.TextDocument) {
    if (document.languageId !== 'helpmake') {
        return;
    }

    const filePath = document.fileName;
    const child = spawn('hm', [ '--check', `-f="${filePath}"` ], {
        cwd : path.dirname(filePath),
        shell : true
    });

    let rawOutput = '';

    child.stdout.on('data', (data: Buffer) => {
        rawOutput += data.toString('utf8');
    });

    child.stderr.on('data', (data: Buffer) => {
        rawOutput += data.toString('utf8');
    });

    child.on('close', (code) => {
        if (code === 0) {
            diagnosticCollection.delete(document.uri);
            return;
        }

        const cleanOutput = rawOutput.replace(ansiRegex, '');
        const diagnostics = parseHelpMakeErrors(cleanOutput, document);
        diagnosticCollection.set(document.uri, diagnostics);
    });
}

function parseHelpMakeErrors(output: string, document: vscode.TextDocument): vscode.Diagnostic[] {
    const diagnostics: vscode.Diagnostic[] = [];
    const lines = output.split(/\r?\n/);

    const fileLineRegex = /\[HelpMake\]\s+Error:\s+[^:\s]+:(\d+):\s+(.+)/;
    const atLineRegex = /\[HelpMake\]\s+Error:\s+(.+?\bat line\s+(\d+).*)/;

    for (const line of lines) {
        let lineNumber: number|null = null;
        let message: string|null = null;

        const match1 = line.match(fileLineRegex);
        const match2 = line.match(atLineRegex);

        if (match1) {
            lineNumber = parseInt(match1[1], 10) - 1;
            message = match1[2].trim();
        } else if (match2) {
            lineNumber = parseInt(match2[2], 10) - 1;
            message = match2[1].trim();
        }

        if (lineNumber !== null && message !== null) {
            const safeLine = Math.max(0, Math.min(lineNumber, document.lineCount - 1));
            const textLine = document.lineAt(safeLine);

            const range = new vscode.Range(safeLine, textLine.firstNonWhitespaceCharacterIndex, safeLine, textLine.text.length);
            const diagnostic = new vscode.Diagnostic(range, message, vscode.DiagnosticSeverity.Error);

            diagnostic.source = 'HelpMake';
            diagnostics.push(diagnostic);
        }
    }

    return diagnostics;
}