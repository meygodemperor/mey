import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { useCardStore } from "@/stores/cardStore";
import { PageShell } from "@/components/crucible/PageShell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toPng } from "html-to-image";
import { motion } from "framer-motion";
import { Download, Save, Search } from "lucide-react";
import { renderCardPreview } from "@/lib/cardRenderer";
import { PokemonCard, type PokemonCardValues } from "@/components/cards/PokemonCard";
import { CardSearchDialog } from "@/components/cards/CardSearchDialog";
import { mapApiCardToValues } from "@/lib/cardApiMapper";
import type { PokemonCardData } from "@/lib/pokemonApi";
import type { CardTemplate, HoloStyle } from "@/lib/templateParser";

const POKEMON_VAR_NAMES = new Set([
  "pokemon_name", "hp", "card_type", "stage", "evolves_from",
  "category", "height", "weight", "ability_name", "ability_text",
  "attack_name", "attack_damage", "attack_text", "attack_cost",
  "weakness_type", "weakness_value", "resist_type", "retreat_cost",
  "flavor_text", "artist", "set_code", "set_number", "rarity",
  "regulation_mark", "holo_style",
]);

function isPokemonTemplate(template: CardTemplate): boolean {
  return template.variables.some((v) => POKEMON_VAR_NAMES.has(v.name));
}

export default function CardBuilder() {
  const navigate = useNavigate();
  const templates = useCardTemplateStore((s) => s.templates);
  const addCard = useCardStore((s) => s.addCard);
  const [selectedTemplate, setSelectedTemplate] = useState<CardTemplate | null>(null);
  const [values, setValues] = useState<Record<string, string | number | undefined>>({});
  const previewRef = useRef<HTMLDivElement>(null);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    if (templates.length > 0 && !selectedTemplate) {
      setSelectedTemplate(templates[0]);
    }
  }, [templates, selectedTemplate]);

  const handleTemplateChange = useCallback(
    (name: string) => {
      const tmpl = templates.find((t) => t.metadata.name === name);
      if (tmpl) {
        setSelectedTemplate(tmpl);
        const defaults: Record<string, string | number | undefined> = {};
        for (const v of tmpl.variables) {
          defaults[v.name] = v.default || (v.type === "integer" ? 0 : "");
        }
        setValues(defaults);
      }
    },
    [templates],
  );

  const handleValueChange = useCallback(
    (name: string, value: string | number) => {
      setValues((prev) => ({ ...prev, [name]: value }));
    },
    [],
  );

  const handleApiSelect = useCallback((card: PokemonCardData) => {
    const mapped = mapApiCardToValues(card);
    setValues(mapped);
    setShowSearch(false);
  }, []);

  const handleSave = useCallback(() => {
    if (!selectedTemplate) return;
    addCard({
      templateName: selectedTemplate.metadata.name,
      name: (values.pokemon_name as string) || (values.card_name as string) || "Unnamed Card",
      values: { ...values },
    });
  }, [selectedTemplate, values, addCard]);

  const handleExportPng = useCallback(async () => {
    if (!previewRef.current) return;
    try {
      const dataUrl = await toPng(previewRef.current, {
        pixelRatio: 4,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `${(values.pokemon_name || values.card_name || "card")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export failed:", err);
    }
  }, [values]);

  const isPokemon = selectedTemplate ? isPokemonTemplate(selectedTemplate) : false;

  if (templates.length === 0) {
    return (
      <PageShell title="Card Builder" description="No templates available. Create one first." actions={undefined}>
        <div className="flex flex-col items-center gap-4 py-20">
          <p className="text-muted-foreground">Create a card template in the Card Editor first.</p>
          <Button onClick={() => navigate("/cards")}>Go to Card Editor</Button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Card Builder"
      description={isPokemon ? "Build Pokémon TCG cards" : "Generate cards from templates"}
      actions={
        <div className="flex gap-2">
          {isPokemon && (
            <Button variant="outline" className="gap-2" onClick={() => setShowSearch(true)}>
              <Search className="h-4 w-4" /> API Search
            </Button>
          )}
          <Button variant="outline" className="gap-2" onClick={handleSave}>
            <Save className="h-4 w-4" /> Save Card
          </Button>
          <Button className="gap-2" onClick={handleExportPng}>
            <Download className="h-4 w-4" /> Export PNG
          </Button>
        </div>
      }
    >
      <div className="flex gap-6">
        <div className="w-96 shrink-0">
          <div className="mb-4">
            <Label>Template</Label>
            <Select
              value={selectedTemplate?.metadata.name || ""}
              onValueChange={handleTemplateChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.metadata.name} value={t.metadata.name}>
                    {t.metadata.name} {isPokemonTemplate(t) ? "⚡" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedTemplate && (
            <ScrollArea className="h-[calc(100vh-16rem)] pr-4">
              <div className="space-y-4">
                <p className="text-xs font-heading uppercase tracking-wider text-muted-foreground">
                  Required Fields
                </p>
                {selectedTemplate.variables
                  .filter((v) => v.required)
                  .map((v) => (
                    <FormField
                      key={v.name}
                      variable={v}
                      value={values[v.name]}
                      onChange={(val) => handleValueChange(v.name, val)}
                    />
                  ))}

                {selectedTemplate.variables.filter((v) => !v.required).length > 0 && (
                  <>
                    <Separator />
                    <p className="text-xs font-heading uppercase tracking-wider text-muted-foreground">
                      Optional Fields
                    </p>
                    {selectedTemplate.variables
                      .filter((v) => !v.required)
                      .map((v) => (
                        <FormField
                          key={v.name}
                          variable={v}
                          value={values[v.name]}
                          onChange={(val) => handleValueChange(v.name, val)}
                        />
                      ))}
                  </>
                )}
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="flex flex-1 items-start justify-center pt-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="overflow-hidden rounded-lg shadow-2xl"
            style={{
              width: isPokemon ? 375 : (selectedTemplate ? selectedTemplate.metadata.card_width / 2 : 375),
              height: isPokemon ? 525 : (selectedTemplate ? selectedTemplate.metadata.card_height / 2 : 525),
            }}
          >
            {selectedTemplate && (
              isPokemon ? (
                <PokemonCard
                  values={values as PokemonCardValues}
                  holoStyle={(values.holo_style as HoloStyle) || "None"}
                  scale={0.5}
                  interactive={false}
                  onImageUrlChange={(url) =>
                    setValues((pv) => ({ ...pv, card_art: url }))
                  }
                />
              ) : (
                <div
                  ref={previewRef}
                  style={{
                    width: selectedTemplate.metadata.card_width,
                    height: selectedTemplate.metadata.card_height,
                    transform: "scale(0.5)",
                    transformOrigin: "top left",
                    position: "relative",
                    overflow: "hidden",
                    backgroundColor: "#0a1a10",
                    fontFamily: "Space Grotesk, sans-serif",
                  }}
                >
                  {renderCardPreview(selectedTemplate, values)}
                </div>
              )
            )}
          </motion.div>
        </div>
      </div>

      <CardSearchDialog
        open={showSearch}
        onClose={() => setShowSearch(false)}
        onSelect={handleApiSelect}
      />
    </PageShell>
  );
}

function FormField({
  variable,
  value,
  onChange,
}: {
  variable: { name: string; label: string; type: string; options?: string[] };
  value: string | number | undefined;
  onChange: (val: string | number) => void;
}) {
  if ((variable.type === "select" || variable.type === "rarity" || variable.type === "card-stage" || variable.type === "holo-style") && variable.options) {
    return (
      <div>
        <Label className="text-xs">{variable.label}</Label>
        <Select value={String(value || "")} onValueChange={onChange}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder={`Select ${variable.label}`} />
          </SelectTrigger>
          <SelectContent>
            {variable.options.map((opt) => (
              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (variable.type === "type-category" && variable.options) {
    return (
      <div>
        <Label className="text-xs">{variable.label}</Label>
        <Select value={String(value || "")} onValueChange={onChange}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder={`Select ${variable.label}`} />
          </SelectTrigger>
          <SelectContent>
            {variable.options.map((opt) => (
              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (variable.type === "integer") {
    return (
      <div>
        <Label className="text-xs">{variable.label}</Label>
        <Input
          type="number"
          value={value ?? 0}
          onChange={(e) => onChange(parseInt(e.target.value) || 0)}
          className="mt-1"
        />
      </div>
    );
  }

  if (variable.type === "damage-value") {
    return (
      <div>
        <Label className="text-xs">{variable.label}</Label>
        <Input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="150"
          className="mt-1"
        />
      </div>
    );
  }

  if (variable.type === "flavor-text" || variable.type === "text") {
    return (
      <div>
        <Label className="text-xs">{variable.label}</Label>
        <textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 h-24 w-full rounded border border-border bg-background p-2 text-sm text-foreground"
        />
      </div>
    );
  }

  return (
    <div>
      <Label className="text-xs">{variable.label}</Label>
      <Input
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1"
      />
    </div>
  );
}
