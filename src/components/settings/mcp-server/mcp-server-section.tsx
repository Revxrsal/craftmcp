import { Label } from '@/components/ui/label.tsx';
import { Switch } from '@/components/ui/switch.tsx';
import { useSettings } from '@/app-state/app-settings.ts';

export function McpServerSection() {
  const runOnStartup = useSettings((state) => state.run_on_startup);
  const runMcpOnStartup = useSettings(
    (state) => state.run_mcp_server_on_startup
  );
  const set = useSettings((state) => state.set);
  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-foreground mb-6">MCP Server</h2>

      <div className="space-y-4 bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="run-on-startup" className="text-sm text-foreground">
              Run on Startup
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Launch Craft when your system starts
            </p>
          </div>
          <Switch
            id="run-on-startup"
            checked={runOnStartup}
            onCheckedChange={(checked) => set({ run_on_startup: checked })}
          />
        </div>

        <div className="h-px bg-border" />

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="auto-start-mcp" className="text-sm text-foreground">
              Automatically Start MCP Server
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Start MCP servers for exposed actions on app launch
            </p>
          </div>
          <Switch
            id="auto-start-mcp"
            checked={runMcpOnStartup}
            onCheckedChange={(checked) =>
              set({ run_mcp_server_on_startup: checked })
            }
          />
        </div>
      </div>
    </section>
  );
}
