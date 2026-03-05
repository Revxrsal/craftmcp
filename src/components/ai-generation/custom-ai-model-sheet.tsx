import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { ChatModel } from '@/gen/bindings.ts';
import { useResultDialog } from '@/dialogs/result-dialog-state.tsx';
import { Label } from '@/components/ui/label.tsx';
import { cn } from '@/lib/utils.ts';
import { Button } from '@/components/ui/button.tsx';
import { useEffect, useState } from 'react';

const [useCustomModelSheet, CustomModelSheet] = useResultDialog<
  {
    original: ChatModel | null;
  },
  {
    updated: ChatModel;
  }
>();

export { CustomModelSheet };

const commonProviders = [
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1' },
  { name: 'Mistral', baseUrl: 'https://api.mistral.ai/v1' },
  { name: 'Together AI', baseUrl: 'https://api.together.xyz/v1' },
  { name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1' },
  { name: 'Perplexity', baseUrl: 'https://api.perplexity.ai' },
];

function ModelSheet() {
  const { close, input, resolve, open } = useCustomModelSheet();
  const [name, setName] = useState('');
  const [modelName, setModelName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [projectId, setProjectId] = useState('');
  const [orgId, setOrgId] = useState('');
  const isNew = !input?.original;

  useEffect(() => {
    if (!open) {
      setTimeout(reset, 300);
      return;
    }
    if (input && input.original) {
      setName(input.original.name);
      setModelName(input.original.model);
      setBaseUrl(input.original.api_base ?? '');
      setApiKey(input.original.api_key ?? '');
      setProjectId(input.original.project_id ?? '');
      setOrgId(input.original.org_id ?? '');
    }
  }, [input?.original, open]);

  const reset = () => {
    setName('');
    setModelName('');
    setBaseUrl('');
    setApiKey('');
    setProjectId('');
    setOrgId('');
  };

  const onPressSubmit = () => {
    if (!baseUrl || !modelName || !name) return;

    const model: ChatModel = {
      id: input?.original?.id ?? crypto.randomUUID(),
      name: name.trim(),
      model: modelName.trim(),
      api_base: baseUrl,
      api_key: apiKey,
      org_id: orgId,
      project_id: projectId,
    };
    resolve?.({ updated: model });
    close();
  };

  const onProviderSelected = (provider: (typeof commonProviders)[number]) => {
    reset();
    setBaseUrl(provider.baseUrl);
    setName(provider.name);
  };

  return (
    <SheetContent className="w-[480px] sm:max-w-[480px] flex flex-col">
      <SheetHeader>
        <SheetTitle>Custom Models</SheetTitle>
        <SheetDescription>
          Add and manage your custom AI model configurations
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto space-y-6 mx-4">
        <div className="space-y-4">
          <div className="mx-1">
            <Label className="text-xs text-muted-foreground mb-2 block">
              Common Providers
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {commonProviders.map((provider) => (
                <button
                  key={provider.name}
                  type="button"
                  onClick={() => onProviderSelected(provider)}
                  className={cn(
                    'px-3 py-2 text-xs rounded-md border transition-colors text-left',
                    baseUrl === provider.baseUrl
                      ? 'bg-accent border-ring text-foreground'
                      : 'bg-card border-border text-foreground hover:bg-accent/50'
                  )}
                >
                  {provider.name}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3 mx-1 ">
            <div>
              <Label className="text-sm text-foreground mb-1.5 block">
                Name
              </Label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                placeholder="e.g. GPT-5 Mini"
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <Label className="text-sm text-foreground mb-1.5 block">
                Model
              </Label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => {
                  setModelName(e.target.value);
                }}
                placeholder="e.g., gpt-5-mini"
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div>
              <Label
                htmlFor="base-url"
                className="text-sm text-foreground mb-1.5 block"
              >
                Base URL
              </Label>
              <input
                id="base-url"
                type="text"
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                }}
                placeholder="https://api.openai.com/v1"
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div>
              <Label
                htmlFor="api-key"
                className="text-sm text-foreground mb-1.5 block"
              >
                API Key
              </Label>
              <input
                id="api-key"
                type="password"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                }}
                placeholder="sk-..."
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <Label className="text-sm text-foreground mb-1.5 block">
                Project ID (optional)
              </Label>
              <input
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                }}
                placeholder="proj_..."
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <Label className="text-sm text-foreground mb-1.5 block">
                Organization ID (optional)
              </Label>
              <input
                value={orgId}
                onChange={(e) => {
                  setOrgId(e.target.value);
                }}
                placeholder="org-..."
                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
        </div>
      </div>
      <SheetFooter className="flex flex-row justify-between">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            resolve?.(null);
            close();
          }}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={onPressSubmit}
          disabled={!baseUrl || !modelName || !name}
        >
          {isNew ? 'Add Model' : 'Update Model'}
        </Button>
      </SheetFooter>
    </SheetContent>
  );
}

export function CustomModelSheetPortal() {
  const { close, open } = useCustomModelSheet();

  return (
    <Sheet
      open={open}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <ModelSheet />
    </Sheet>
  );
}
