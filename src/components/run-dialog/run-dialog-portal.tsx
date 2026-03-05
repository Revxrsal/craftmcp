import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { JsonValue } from '@/gen/bindings.ts';
import { JsonForm } from '@/components/run-dialog/json-form.tsx';
import { Form } from '@rjsf/shadcn';
import validator from '@rjsf/validator-ajv8';
import { useGenerateSchema } from '@/hooks/use-generate-schema.ts';
import { Spinner } from '@/components/ui/spinner.tsx';
import {
  ResultDialogPortal,
  useResultDialog,
} from '@/dialogs/result-dialog-state.tsx';
import { useRunFormValues } from '@/components/run-dialog/use-run-form-values.ts';

type SchemaQuery = ReturnType<typeof useGenerateSchema>;

const [useRunDialogState, RunDialog] = useResultDialog<
  { actionId: string },
  { params: any }
>();

export { RunDialog };

function RunDialogContent({ schema }: { schema: SchemaQuery }) {
  const push = useRunFormValues((state) => state.push);
  const getForm = useRunFormValues((state) => state.form);
  const [mode, setMode] = useState<'form' | 'json'>('form');
  const input = useRunDialogState((state) => state.input);
  const [formParams, setFormParams] = useState<JsonValue>({});
  const [jsonParams, setJsonParams] = useState(JSON.stringify({}, null, 2));
  const close = useRunDialogState((state) => state.close);
  const resolve = useRunDialogState((state) => state.resolve);

  useEffect(() => {
    if (input && input.actionId) {
      const old = getForm(input.actionId) ?? {};
      setFormParams(old);
      setJsonParams(JSON.stringify(old, null, 2));
    }
  }, [input?.actionId]);
  if (!input) {
    return null;
  }
  const syncFormToJson = (newParams: any) => {
    setJsonParams(JSON.stringify(newParams, null, 2));
    push(input.actionId, newParams);
  };

  const syncJsonToForm = (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      setFormParams(parsed);
      push(input.actionId, parsed);
    } catch (error) {
      // Validation is now handled by Monaco
    }
  };

  const onFormChange = (newParams: any) => {
    setFormParams(newParams);
    syncFormToJson(newParams);
  };

  const onJsonChange = (value: string) => {
    setJsonParams(value);
    syncJsonToForm(value);
  };

  const onPressCancel = () => {
    resolve?.(null);
    close();
  };

  const onPressRun = () => {
    try {
      const params = mode === 'form' ? formParams : JSON.parse(jsonParams);
      resolve?.({ params });
      close();
    } catch (error) {
      console.error('[v0] Failed to parse parameters:', error);
    }
  };

  return (
    <DialogContent className="max-w-lg flex flex-col max-h-[90vh]">
      <DialogHeader>
        <DialogTitle>Run Action</DialogTitle>
      </DialogHeader>

      {(schema.isFetching || schema.isPending) && (
        <div className="flex flex-col gap-3 justify-center items-center h-full">
          <Spinner className="w-10 h-10" />
          <p>Generating form...</p>
        </div>
      )}

      {schema && !schema.isFetching && !schema.isPending && (
        <div className="space-y-5 overflow-y-auto flex-1 pr-1">
          {/* Tab Switcher */}
          <div className="flex gap-1 bg-muted/30 p-1 rounded-md">
            <button
              type="button"
              onClick={() => setMode('form')}
              className={cn(
                'flex-1 px-3 py-2 text-sm font-medium rounded transition-colors',
                mode === 'form'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Form
            </button>
            <button
              type="button"
              onClick={() => setMode('json')}
              className={cn(
                'flex-1 px-3 py-2 text-sm font-medium rounded transition-colors',
                mode === 'json'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              JSON
            </button>
          </div>

          {/* Form Mode */}
          {mode === 'form' && schema.data && (
            <div className="space-y-1.5">
              <Form
                schema={schema.data}
                key={JSON.stringify(schema.data)}
                validator={validator}
                initialFormData={formParams}
                onChange={({ formData }) => {
                  onFormChange(formData);
                }}
                children={true}
              />
            </div>
          )}

          {/* JSON Mode */}
          {mode === 'json' && schema.data && (
            <>
              <JsonForm
                json={jsonParams}
                onJsonChange={onJsonChange}
                schema={schema.data}
              />
            </>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-2">
        Hold <kbd className="rounded border px-1">Shift</kbd> to run with the
        last parameters you provided
      </p>

      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onPressCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={onPressRun} className="gap-2">
          <Play className="w-3.5 h-3.5" />
          Run Action
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export function RunDialogPortal({ schema }: { schema: SchemaQuery }) {
  const state = useRunDialogState();
  return (
    <ResultDialogPortal state={state}>
      <RunDialogContent schema={schema} />
    </ResultDialogPortal>
  );
}
