export type VariableType =
  | "string"
  | "text"
  | "integer"
  | "image"
  | "select"
  | "energy-cost"
  | "damage-value"
  | "flavor-text"
  | "type-category"
  | "rarity"
  | "card-stage"
  | "holo-style";

export interface TemplateVariable {
  name: string;
  label: string;
  type: VariableType;
  required: boolean;
  options?: string[];
  default?: string | number;
}

export const POKEMON_TYPES = [
  "Grass", "Fire", "Water", "Lightning",
  "Psychic", "Fighting", "Darkness", "Metal",
  "Colorless", "Dragon", "Fairy",
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

export const POKEMON_RARITIES = [
  "Common", "Uncommon", "Rare", "Double Rare",
  "Ultra Rare", "Illustration Rare",
  "Special Illustration Rare", "Hyper Rare",
] as const;

export const POKEMON_STAGES = [
  "Basic", "Stage 1", "Stage 2", "Mega", "ex", "V", "VMAX", "VSTAR",
] as const;

export const HOLO_STYLES = [
  "None", "Standard Holo", "Reverse Holo",
  "Cosmos", "Rainbow", "Gold",
] as const;

export type HoloStyle = (typeof HOLO_STYLES)[number];

export interface CardLayer {
  id: string;
  type: "text" | "image" | "shape" | "group";
  name: string;
  parent: string | null;
  visible: boolean;
  locked: boolean;
  opacity: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  content?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: string;
  color?: string;
  textAlign?: "left" | "center" | "right";
  letterSpacing?: number;
  lineHeight?: number;
  strokeColor?: string;
  strokeWidth?: number;
  src?: string;
  fit?: "fill" | "contain" | "cover" | "tile";
  cornerRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  shapeType?: "rectangle" | "ellipse";
  fillColor?: string;
  collapsed?: boolean;
}

export interface CardTemplate {
  version: string;
  kind: string;
  metadata: {
    name: string;
    description?: string;
    card_width: number;
    card_height: number;
    dpi: number;
    thumbnail?: string;
  };
  variables: TemplateVariable[];
  layers: CardLayer[];
}

const VARIABLE_REGEX = /\{\{\s*([A-Za-z0-9_.\-]+)\s*\}\}/g;

export function extractVariableNames(text: string): string[] {
  const names = new Set<string>();
  let match;
  while ((match = VARIABLE_REGEX.exec(text)) !== null) {
    names.add(match[1]);
  }
  return Array.from(names);
}

export function interpolateText(
  text: string,
  values: Record<string, string | number | undefined>,
): string {
  return text.replace(VARIABLE_REGEX, (_, name: string) => {
    const val = values[name];
    return val !== undefined ? String(val) : `{{${name}}}`;
  });
}

export function validateTemplate(template: CardTemplate): string[] {
  const errors: string[] = [];
  if (!template.metadata.name) errors.push("Template name is required");
  if (!template.metadata.card_width) errors.push("Card width is required");
  if (!template.metadata.card_height) errors.push("Card height is required");
  for (const layer of template.layers) {
    if (layer.type === "text" && layer.content) {
      const vars = extractVariableNames(layer.content);
      for (const v of vars) {
        if (!template.variables.find((tv) => tv.name === v)) {
          errors.push(
            `Layer "${layer.name}" references undefined variable "${v}"`,
          );
        }
      }
    }
  }
  return errors;
}

export function createDefaultTemplate(name: string): CardTemplate {
  return {
    version: "1.0",
    kind: "CardTemplate",
    metadata: {
      name,
      description: "",
      card_width: 750,
      card_height: 1050,
      dpi: 300,
    },
    variables: [
      {
        name: "card_name",
        label: "Card Name",
        type: "string",
        required: true,
      },
      {
        name: "card_art",
        label: "Card Artwork",
        type: "image",
        required: true,
      },
      {
        name: "description",
        label: "Description",
        type: "text",
        required: false,
      },
    ],
    layers: [
      {
        id: "bg",
        type: "image",
        name: "Background",
        parent: null,
        visible: true,
        locked: true,
        opacity: 1,
        x: 0,
        y: 0,
        width: 750,
        height: 1050,
        rotation: 0,
        zIndex: 0,
        src: "",
        fit: "fill",
      },
      {
        id: "title_group",
        type: "group",
        name: "Title Banner",
        parent: null,
        visible: true,
        locked: false,
        opacity: 1,
        x: 0,
        y: 0,
        width: 750,
        height: 100,
        rotation: 0,
        zIndex: 10,
      },
      {
        id: "card_name_text",
        type: "text",
        name: "Card Name",
        parent: "title_group",
        visible: true,
        locked: false,
        opacity: 1,
        x: 50,
        y: 30,
        width: 650,
        height: 60,
        rotation: 0,
        zIndex: 1,
        content: "{{card_name}}",
        fontFamily: "Cinzel",
        fontSize: 36,
        fontWeight: "bold",
        fontStyle: "normal",
        color: "#ffffff",
        textAlign: "center",
        letterSpacing: 1,
        lineHeight: 1.2,
        strokeColor: "#000000",
        strokeWidth: 2,
      },
      {
        id: "art_group",
        type: "group",
        name: "Artwork",
        parent: null,
        visible: true,
        locked: false,
        opacity: 1,
        x: 0,
        y: 0,
        width: 750,
        height: 1050,
        rotation: 0,
        zIndex: 5,
      },
      {
        id: "art_image",
        type: "image",
        name: "Card Art",
        parent: "art_group",
        visible: true,
        locked: false,
        opacity: 1,
        x: 25,
        y: 120,
        width: 700,
        height: 500,
        rotation: 0,
        zIndex: 0,
        src: "",
        fit: "cover",
        cornerRadius: 12,
      },
      {
        id: "desc_text",
        type: "text",
        name: "Description",
        parent: null,
        visible: true,
        locked: false,
        opacity: 1,
        x: 50,
        y: 650,
        width: 650,
        height: 200,
        rotation: 0,
        zIndex: 20,
        content: "{{description}}",
        fontFamily: "Space Grotesk",
        fontSize: 18,
        fontWeight: "normal",
        fontStyle: "normal",
        color: "#d0d0e0",
        textAlign: "left",
        letterSpacing: 0,
        lineHeight: 1.5,
      },
    ],
  };
}
