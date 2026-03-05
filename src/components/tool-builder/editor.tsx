import { useEffect, useRef } from 'react';
import { Editor, type EditorProps, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { type editor } from 'monaco-editor';
import { useResolvedTheme } from '@/app-state/preferences-state.ts';
import { useSettings } from '@/app-state/app-settings.ts';
import type { Options } from 'prettier';
import * as prettier from 'prettier';
import * as parserTypeScript from 'prettier/parser-typescript';
import parserEstree from 'prettier/plugins/estree';
import { toMonacoKeyMods } from '@/components/settings/keyboard/app-keybinds.ts';
import { toast } from 'sonner';

export function ScriptEditor(props: EditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const theme = useResolvedTheme();
  const codeFontSize = useSettings((state) => state.code_font_size);
  const codeFont = useSettings((state) => state.code_font);
  const lineHeight = useSettings((state) => state.line_height);
  const formatCodeKey = useSettings((state) => state.kb_format_code);
  const shrinkSelKey = useSettings((state) => state.kb_shrink_selection);
  const expandSelKey = useSettings((state) => state.kb_expand_selection);
  const deleteLineKey = useSettings((state) => state.kb_delete_line);
  const prettierEnabled = useSettings((state) => state.prettier_enabled);
  const prettierConf = useSettings((state) => state.prettier_config);

  const organizeImports = async (
    editor: monaco.editor.IStandaloneCodeEditor
  ) => {
    const action = editor.getAction('editor.action.organizeImports');
    if (!action) {
      console.log('Organize imports action not found');
      return;
    }
    await action.run();
    // Give Monaco time to actually apply the edits to the model
    await new Promise((resolve) => setTimeout(resolve, 300));
  };
  const formatCode = async (editor: monaco.editor.IStandaloneCodeEditor) => {
    if (!editorRef.current) return;

    const model = editorRef.current.getModel();
    if (!model) return;

    try {
      // 1. Remove unused imports (TypeScript)
      await organizeImports(editor);

      if (prettierEnabled) {
        const config = {
          ...(prettierConf as Options),
          parser: 'typescript',
          plugins: [parserTypeScript, parserEstree],
        };
        const formatted = await prettier.format(model.getValue(), config);
        const range = model.getFullModelRange();
        editorRef.current.executeEdits('prettier', [
          {
            range,
            text: formatted,
          },
        ]);
      }
    } catch (error) {
      toast.error(`Format error: ${JSON.stringify(error)}`);
    }
  };

  // Determine effective theme
  const monacoTheme = theme === 'dark' ? 'custom-dark' : 'custom-light';

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monaco.editor.defineTheme('custom-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#fcfcfc', // --editor-bg: oklch(0.99 0 0)
        'editorGutter.background': '#fcfcfc',
        'editor.lineHighlightBackground': '#f7f7f7', // --editor-line: oklch(0.97 0 0)
        'editorLineNumber.foreground': '#71717a80',
      },
    });

    monaco.editor.defineTheme('custom-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0a0a0a',
        'editorGutter.background': '#0a0a0a',
        'editor.lineHighlightBackground': '#171717',
        'editorLineNumber.foreground': '#71717a80',
      },
    });

    // Set initial theme
    monaco.editor.setTheme(monacoTheme);
    // Wait for fonts to be ready, then remeasure
    if (document.fonts) {
      document.fonts.ready.then(() => {
        setTimeout(() => {
          monaco.editor.remeasureFonts();
        }, 100);
      });
    }

    editor.addAction({
      id: 'format-document',
      label: 'Format Document',
      keybindings: [toMonacoKeyMods(formatCodeKey)],
      run: async () => {
        await formatCode(editor);
      },
    });

    editor.addCommand(toMonacoKeyMods(expandSelKey), () => {
      editor.trigger('keyboard', 'editor.action.smartSelect.expand', {});
    });

    editor.addCommand(
      toMonacoKeyMods(shrinkSelKey), // Ctrl+Shift+W
      () => {
        editor.trigger('keyboard', 'editor.action.smartSelect.shrink', {});
      }
    );
    editor.addCommand(toMonacoKeyMods(deleteLineKey), () => {
      editor.trigger('keyboard', 'editor.action.deleteLines', {});
    });
  };

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({ theme: monacoTheme });
    }
  }, [monacoTheme]);

  return (
    <Editor
      {...props}
      onMount={(editor, monaco) => {
        handleEditorDidMount(editor, monaco);
        props.onMount?.(editor, monaco);
      }}
      theme={monacoTheme}
      options={{
        lineNumbersMinChars: 4,
        lineDecorationsWidth: 12,
        padding: {
          top: 12,
          bottom: 12,
        },
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        lineNumbers: 'on',
        glyphMargin: true,
        renderLineHighlight: 'none',
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        overviewRulerLanes: 0,
        folding: false,
        tabSize: 2,
        insertSpaces: true,
        scrollbar: {
          vertical: 'auto',
          horizontal: 'auto',
          useShadows: false,
          verticalScrollbarSize: 10,
          horizontalScrollbarSize: 10,
        },
        quickSuggestions: true,
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnEnter: 'on',
        tabCompletion: 'on',
        wordBasedSuggestions: 'off',
        ...props.options,
        fontSize: codeFontSize,
        lineHeight: Math.round(lineHeight * codeFontSize),
        fontFamily: codeFont,
      }}
    />
  );
}
