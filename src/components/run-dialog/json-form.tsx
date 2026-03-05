import { JsonEditor } from '@/components/tool-builder/json-editor.tsx';
import type { RJSFSchema } from '@rjsf/utils';
import { useState } from 'react';

export function JsonForm({
  json,
  onJsonChange,
  height = '240px',
  schema,
}: {
  json: string;
  onJsonChange: (json: string) => void;
  height?: string;
  schema?: RJSFSchema;
}) {
  const [jsonError, setJsonError] = useState('');
  return (
    <div>
      <JsonEditor
        value={json}
        onChange={onJsonChange}
        onValidationChange={(isValid, error) => {
          setJsonError(isValid ? '' : error || 'Invalid JSON');
        }}
        schema={schema}
        height={height}
      />
      {jsonError && (
        <p className="mt-2 text-xs text-destructive">{jsonError}</p>
      )}
    </div>
  );
}
