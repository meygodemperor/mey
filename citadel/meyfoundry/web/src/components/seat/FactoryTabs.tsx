/**
 * FactoryTabs — the seat tab strip for the factory floor pages: one
 * sun-origin MeyMandalaTabs (the Avatar seat ritual) whose tagged
 * eyes are the factory's shelves. The selector page is /shelves
 * (the mandala owns the screen there, like /enlighten in MeyAvatar);
 * catalogue, workshop, materials, loadout and forge are its sub-pages
 * carrying the minimized card.
 */
import SeatMandalaTabs from "./SeatMandalaTabs";

export function FactoryTabs() {
  return (
    <SeatMandalaTabs
      label="Factory shelves"
      selectorHref="/shelves"
      tabs={[
        { value: "catalogue", element: "earth", label: "Catalogue", href: "/catalogue" },
        { value: "workshop", element: "fire", label: "Workshop", href: "/orders" },
        { value: "materials", element: "water", label: "Materials", href: "/materials" },
        { value: "loadout", element: "air", label: "Loadout", href: "/loadout" },
        { value: "forge", element: "sky", label: "Forge", href: "/forge" },
      ]}
    />
  );
}
