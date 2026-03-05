import { Label } from '@/components/ui/label.tsx';
import { useSettings } from '@/app-state/app-settings.ts';
import { useState } from 'react';
import { Switch } from '@/components/ui/switch.tsx';
import { JsonEditor } from '@/components/tool-builder/json-editor.tsx';
import prettierSchema from './prettier-schema.json';
import type { RJSFSchema } from '@rjsf/utils';

export function PrettierSection() {
  const [jsonError, setJsonError] = useState('');
  const prettierEnabled = useSettings((state) => state.prettier_enabled);
  const prettierConf = useSettings((state) => state.prettier_config);
  const [json, setJson] = useState(JSON.stringify(prettierConf, null, 2));
  const set = useSettings((state) => state.set);
  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-foreground mb-6">
        Prettier settings
      </h2>

      <div className="space-y-4 bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="run-on-startup" className="text-sm text-foreground">
              Enabled
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Run Prettier on code
            </p>
          </div>
          <Switch
            id="run-on-startup"
            checked={prettierEnabled}
            onCheckedChange={(checked) => set({ prettier_enabled: checked })}
          />
        </div>

        <div className="h-px bg-border" />

        <div>
          <Label htmlFor="auto-start-mcp" className="text-sm text-foreground">
            Prettier configuration
          </Label>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            Start MCP servers for exposed actions on app launch
          </p>
          <JsonEditor
            value={json}
            onChange={(j) => {
              setJson(j);
              try {
                set({ prettier_config: JSON.parse(j) });
              } catch (err: any) {}
            }}
            onValidationChange={(isValid, error) => {
              setJsonError(isValid ? '' : error || 'Invalid JSON');
            }}
            schema={prettierSchema as RJSFSchema}
            height={'300px'}
            options={{
              readOnly: !prettierEnabled,
            }}
          />
          {jsonError && (
            <p className="mt-2 text-xs text-destructive">{jsonError}</p>
          )}
        </div>
      </div>
    </section>
  );
}
