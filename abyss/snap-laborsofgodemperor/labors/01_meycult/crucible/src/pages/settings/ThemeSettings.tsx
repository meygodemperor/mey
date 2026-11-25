import { useSettingStore } from "@/stores/settingStore";
import { PageShell } from "@/components/crucible/PageShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Separator } from "@/components/ui/separator";

const THEME_PRESETS = [
  { id: "crucible-dark", name: "Crucible Dark", bg: "#05120a", fg: "#e8ecea", accent: "#22e06a" },
  { id: "crucible-amber", name: "Crucible Amber", bg: "#0a0805", fg: "#e8dcc8", accent: "#ffb347" },
  { id: "crucible-ice", name: "Crucible Ice", bg: "#050a12", fg: "#c8dce8", accent: "#47b3ff" },
  { id: "meycult-classic", name: "MeyCult Classic", bg: "#030d07", fg: "#d6ffe2", accent: "#22e06a" },
];

export function ThemeSettings() {
  const themePreset = useSettingStore((s) => s.themePreset);
  const setThemePreset = useSettingStore((s) => s.setThemePreset);

  return (
    <PageShell
      title="Theme Settings"
      description="Customize the editor appearance"
      actions={
        <Button
          variant="outline"
          onClick={() => setThemePreset("crucible-dark")}
        >
          Reset to Default
        </Button>
      }
    >
      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading">Theme Preset</CardTitle>
            <CardDescription>
              Choose a color scheme for the editor interface
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ToggleGroup
              type="single"
              value={themePreset}
              onValueChange={(v) => v && setThemePreset(v)}
              className="grid grid-cols-2 gap-3"
            >
              {THEME_PRESETS.map((preset) => (
                <ToggleGroupItem
                  key={preset.id}
                  value={preset.id}
                  className="h-auto p-4 flex-col items-start gap-2 data-[state=on]:ring-2 data-[state=on]:ring-crucible-accent"
                >
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex -space-x-1">
                      <div
                        className="w-5 h-5 rounded-full border border-border"
                        style={{ backgroundColor: preset.bg }}
                      />
                      <div
                        className="w-5 h-5 rounded-full border border-border"
                        style={{ backgroundColor: preset.fg }}
                      />
                      <div
                        className="w-5 h-5 rounded-full border border-border"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </div>
                    <span className="font-heading text-sm">{preset.name}</span>
                  </div>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading">Color Preview</CardTitle>
            <CardDescription>
              How the current theme colors appear
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Background</Label>
              <div className="mt-1 h-12 rounded border border-border bg-background flex items-center px-4">
                <code className="text-xs text-muted-foreground font-mono">--color-background</code>
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Surface / Card</Label>
              <div className="mt-1 h-12 rounded border border-border bg-card flex items-center px-4">
                <code className="text-xs text-muted-foreground font-mono">--color-card</code>
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Accent (Primary)</Label>
              <div className="mt-1 h-12 rounded border border-border bg-primary flex items-center px-4">
                <code className="text-xs text-muted-foreground font-mono">--color-primary</code>
              </div>
            </div>

            <Separator />

            <div>
              <Label className="text-xs text-muted-foreground">Typography Preview</Label>
              <div className="mt-2 space-y-2">
                <p className="font-heading text-2xl">Rajdhani Heading — The Crucible</p>
                <p className="font-body text-base">Space Grotesk Body — Where the hero's worlds is forged</p>
                <p className="font-mono text-sm">Space Mono Code — system.register("meycult")</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading">Rarity Colors</CardTitle>
            <CardDescription>
              Item rarity color swatches used across the editor
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-3">
              {[
                { name: "Common", color: "#9d9d9d" },
                { name: "Uncommon", color: "#1eff00" },
                { name: "Rare", color: "#0070dd" },
                { name: "Epic", color: "#a335ee" },
                { name: "Mythic", color: "#ff8000" },
              ].map((r) => (
                <div key={r.name} className="text-center space-y-2">
                  <div
                    className="h-16 rounded border"
                    style={{
                      backgroundColor: `${r.color}15`,
                      borderColor: `${r.color}40`,
                      boxShadow: `0 0 12px ${r.color}20`,
                    }}
                  />
                  <p className="text-xs font-mono" style={{ color: r.color }}>
                    {r.name}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
