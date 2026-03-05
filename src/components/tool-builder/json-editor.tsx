import { type EditorProps, type OnMount } from '@monaco-editor/react';
import { ScriptEditor } from '@/components/tool-builder/editor.tsx';
import type { editor } from 'monaco-editor';
import { MarkerSeverity } from 'monaco-editor';
import type { RJSFSchema } from '@rjsf/utils';

interface JsonEditorProps {
  value: string;
  onChange: (value: string) => void;
  onValidationChange?: (isValid: boolean, error?: string) => void;
  height?: string | number;
  schema?: RJSFSchema;
}

type SupportedMonacoProps = Omit<
  EditorProps,
  'value' | 'onChange' | 'language' | 'height'
>;

export function JsonEditor({
  value,
  onChange,
  onValidationChange,
  height = '240px',
  schema,
  onMount,
  ...monacoProps
}: JsonEditorProps & SupportedMonacoProps) {
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    const model = editor.getModel();
    if (schema && model) {
      monaco.json.jsonDefaults.setDiagnosticsOptions({
        validate: true,
        allowComments: false,
        schemas: [
          {
            uri: 'inmemory://json-schema',
            fileMatch: [model.uri.toString()],
            schema,
          },
        ],
      });
    }

    if (model && onValidationChange) {
      const checkValidation = () => {
        const markers: editor.IMarker[] = monaco.editor.getModelMarkers({
          resource: model.uri,
        });
        const hasErrors = markers.some(
          (m) => m.severity === MarkerSeverity.Error
        );

        if (hasErrors) {
          const firstError = markers.find(
            (m) => m.severity === MarkerSeverity.Error
          );
          onValidationChange(false, firstError?.message || 'Invalid JSON');
        } else {
          onValidationChange(true);
        }
      };

      // Check validation on model change
      // monaco.editor.onDidChangeMarkers(() => {
      //   checkValidation();
      // });

      // Initial check
      setTimeout(checkValidation, 100);
      onMount?.(editor, monaco);
    }
  };

  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <ScriptEditor
        {...monacoProps}
        height={height}
        language="json"
        value={value}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        options={{
          quickSuggestions: true,
          suggestOnTriggerCharacters: true,
          formatOnPaste: true,
          formatOnType: true,
          ...monacoProps?.options,
        }}
      />
    </div>
  );
}
