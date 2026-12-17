/** MeyParadise seat mandala tabs — sky enthroned: the sky tab is the
 * selector seat (/dashboard), so the mandala opens on the sky eye. */
import SeatMandalaTabs, { type SeatMandalaTabDef } from "./SeatMandalaTabs";

const TABS: SeatMandalaTabDef[] = [
  { value: "citadel", element: "sky", label: "Citadel", href: "/dashboard" },
  { value: "homes", element: "earth", label: "Homes", href: "/homes" },
  { value: "devices", element: "sun", label: "Devices", href: "/devices" },
  { value: "routines", element: "fire", label: "Routines", href: "/routines" },
  { value: "energy", element: "water", label: "Energy", href: "/energy" },
  { value: "security", element: "abyss", label: "Security", href: "/security" },
  { value: "superium", element: "air", label: "Superium", href: "/superium" },
  // Ledger has no seat in the sun mandala (lightning is unseated there);
  // it is linked from the Citadel and Energy seats instead.
];

export default function SeatTabs() {
  return (
    <SeatMandalaTabs label="MeyParadise citadel seats" tabs={TABS} selectorHref="/dashboard" />
  );
}
