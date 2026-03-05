import { ScriptEditor } from '@/components/tool-builder/editor.tsx';
import { commands } from '@/gen/bindings.ts';
import AutoImport from '@kareemkermad/monaco-auto-import';
import { useRef, useState } from 'react';
import * as monaco from 'monaco-editor';
import type { Import } from '@kareemkermad/monaco-auto-import/lib/auto-complete/import-db';

const API_TYPES = Object.entries(await commands.getApiTypes()) as [
  string,
  string,
][];

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  fileName: string;
}

export function CodeEditor({ code, onChange, fileName }: CodeEditorProps) {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [definitionView, setDefinitionView] = useState<{
    moduleName: string;
    content: string;
  } | null>(null);

  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  const tsFileName = fileName.endsWith('.ts') ? fileName : `${fileName}.ts`;

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Editor */}
      <div className="flex-1 flex flex-col bg-editor-bg overflow-hidden">
        {/* File tab with format button */}
        <div className="h-8 bg-muted/50 border-b border-border flex items-center px-2">
          <div className="flex items-center gap-2 px-2 py-1 bg-editor-bg border border-border border-b-0 rounded-t text-xs text-foreground/80">
            <span className="w-2 h-2 rounded-full bg-chart-1" />
            {tsFileName}
          </div>
        </div>

        {/* Monaco Editor */}
        <div className="flex-1">
          <ScriptEditor
            height="100%"
            language="typescript"
            path={`file:///${tsFileName}`}
            value={code}
            onMount={async (editor, monacoInstance) => {
              editorRef.current = editor;
              editor.updateOptions({
                gotoLocation: {
                  multiple: 'goto',
                },
              });

              // Add type definitions
              API_TYPES.forEach(([moduleName, dtsContent]) => {
                const filePath = `file:///node_modules/@craftmcp/${moduleName}/index.d.ts`;

                monacoInstance.typescript.typescriptDefaults.addExtraLib(
                  dtsContent,
                  filePath
                );
              });
              const [libDts, libDomDts, libEs2022Dts] = await Promise.all([
                import('@/lib/ts-api/lib.d.ts?raw'),
                import('@/lib/ts-api/lib.dom.d.ts?raw'),
                import('@/lib/ts-api/lib.es2022.d.ts?raw'),
              ]);
              monacoInstance.typescript.typescriptDefaults.addExtraLib(
                libDts.default,
                'ts:lib.d.ts'
              );
              monacoInstance.typescript.typescriptDefaults.addExtraLib(
                libDomDts.default,
                'ts:lib.dom.d.ts'
              );
              monacoInstance.typescript.typescriptDefaults.addExtraLib(
                libEs2022Dts.default,
                'ts:lib.es2022.d.ts'
              );

              // Configure TypeScript compiler options
              monacoInstance.typescript.typescriptDefaults.setCompilerOptions({
                target: monacoInstance.typescript.ScriptTarget.ES2022,
                allowNonTsExtensions: true,
                moduleResolution:
                  monacoInstance.typescript.ModuleResolutionKind.NodeJs,
                module: monacoInstance.typescript.ModuleKind.ESNext,
                noEmit: true,
                esModuleInterop: true,
                allowJs: true,
                checkJs: false,
                lib: ['es2022', 'dom'],
              });

              monacoInstance.typescript.typescriptDefaults.setDiagnosticsOptions(
                {
                  noSemanticValidation: false,
                  noSyntaxValidation: false,
                }
              );

              monacoInstance.typescript.typescriptDefaults.setEagerModelSync(
                true
              );

              // Custom parser for auto-import
              function parseExports(dtsContent: string): Import[] {
                const exports: Import[] = [];

                const contentMatch = dtsContent.match(
                  /declare module ['"]@craftmcp\/\w+['"]\s*\{([\s\S]*)\}/
                );
                const content = contentMatch ? contentMatch[1] : dtsContent;

                const constRegex = /export\s+(?:declare\s+)?const\s+(\w+)/g;
                let match;
                while ((match = constRegex.exec(content)) !== null) {
                  exports.push({ name: match[1], type: 'type' });
                }

                const functionRegex =
                  /export\s+(?:declare\s+)?function\s+(\w+)/g;
                while ((match = functionRegex.exec(content)) !== null) {
                  exports.push({ name: match[1], type: 'type' });
                }

                return exports;
              }

              // Initialize AutoImport
              const autoImport = new AutoImport({
                monaco: monacoInstance,
                editor,
                spacesBetweenBraces: true,
                doubleQuotes: true,
                semiColon: true,
                alwaysApply: true,
              });

              const files = API_TYPES.map(([moduleName, dtsContent]) => {
                return {
                  path: `@craftmcp/${moduleName}`,
                  aliases: [`@craftmcp/${moduleName}`],
                  imports: parseExports(dtsContent),
                };
              });

              autoImport.imports.saveFiles(files);

              const model = editor.getModel();
              if (model) {
                const language = model.getLanguageId();
                if (language !== 'typescript') {
                  monacoInstance.editor.setModelLanguage(model, 'typescript');
                }
              }

              // Override "Go to Definition" to show our custom type definitions
              editor.addAction({
                id: 'show-type-definition',
                label: 'Show Type Definition',
                keybindings: [
                  monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.F12, // Ctrl+F12 or Cmd+F12
                ],
                contextMenuGroupId: 'navigation',
                contextMenuOrder: 1.5,
                run: async (ed) => {
                  const position = ed.getPosition();
                  if (!position) return;

                  const model = ed.getModel();
                  if (!model) return;

                  const word = model.getWordAtPosition(position);
                  if (!word) return;

                  const text = model.getValue();

                  // Check if the word is from an @craftmcp import
                  const importRegex = new RegExp(
                    `import\\s+{[^}]*\\b${word.word}\\b[^}]*}\\s+from\\s+['"](@craftmcp/\\w+)['"]`,
                    'g'
                  );

                  const match = importRegex.exec(text);
                  if (match) {
                    const modulePath = match[1]; // e.g., "@craftmcp/shell"
                    const moduleName = modulePath.replace('@craftmcp/', '');

                    // Find the type definition
                    const typeEntry = API_TYPES.find(
                      ([name]) => name === moduleName
                    );
                    if (typeEntry) {
                      setDefinitionView({
                        moduleName: modulePath,
                        content: typeEntry[1],
                      });
                    }
                  }
                },
              });

              // Also handle Ctrl+Click (Cmd+Click on Mac)
              editor.onMouseDown((e) => {
                if (e.event.ctrlKey || e.event.metaKey) {
                  const position = e.target.position;
                  if (!position) return;

                  const model = editor.getModel();
                  if (!model) return;

                  const word = model.getWordAtPosition(position);
                  if (!word) return;

                  const text = model.getValue();

                  const importRegex = new RegExp(
                    `import\\s+{[^}]*\\b${word.word}\\b[^}]*}\\s+from\\s+['"](@craftmcp/\\w+)['"]`,
                    'g'
                  );

                  const match = importRegex.exec(text);
                  if (match) {
                    const modulePath = match[1];
                    const moduleName = modulePath.replace('@craftmcp/', '');

                    const typeEntry = API_TYPES.find(
                      ([name]) => name === moduleName
                    );
                    if (typeEntry) {
                      setDefinitionView({
                        moduleName: modulePath,
                        content: typeEntry[1],
                      });
                    }
                  }
                }
              });
            }}
            onChange={handleEditorChange}
          />
        </div>
      </div>

      {/* Type Definition Sidebar */}
      {definitionView && (
        <div className="w-96 border-l border-border flex flex-col bg-editor-bg">
          <div className="h-8 bg-muted/50 border-b border-border flex items-center justify-between px-2">
            <span className="text-xs text-foreground/80">
              {definitionView.moduleName}
            </span>
            <button
              onClick={() => setDefinitionView(null)}
              className="text-xs px-2 py-1 hover:bg-accent rounded"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-auto">
            <ScriptEditor
              height="100%"
              language="typescript"
              value={definitionView.content}
              options={{
                readOnly: true,
                minimap: { enabled: false },
                lineNumbers: 'on',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
