import MeyPriceTicker from "./MeyPriceTicker";
import MeySpellPreview from "./MeySpellPreview";
import MeyProphecyPreview from "./MeyProphecyPreview";
import MeyWalletTeaser from "./MeyWalletTeaser";
import MeyLoreWheel from "./MeyLoreWheel";
import MeyQuestStart from "./MeyQuestStart";
import MeyTarotPack from "./MeyTarotPack";

export {
  MeyPriceTicker,
  MeySpellPreview,
  MeyProphecyPreview,
  MeyWalletTeaser,
  MeyLoreWheel,
  MeyQuestStart,
  MeyTarotPack,
};

/**
 * Interactive — the unique landing interactive per cult. One per cult,
 * never repeated. All mock/preview: no network, no wallet, no navigation.
 */
export default function Interactive({ id, color }: { id: string; color: string }) {
  switch (id) {
    case "illuminati":
      return <MeyPriceTicker color={color} />;
    case "masonry":
      return <MeySpellPreview color={color} />;
    case "way":
      return <MeyProphecyPreview color={color} />;
    case "mandala":
      return <MeyWalletTeaser color={color} />;
    case "cross":
      return <MeyLoreWheel color={color} />;
    case "void":
      return <MeyQuestStart color={color} />;
    case "god":
      return <MeyTarotPack color={color} />;
    default:
      return null;
  }
}
