/**
 * The Enlighten tab strip — the sky seat's sun mandala: Journal rides the
 * water eye, Mandala the sky eye. `/enlighten` is the selector page;
 * picks route to `/enlighten/journal` and `/enlighten/mandala`.
 */
import SeatMandalaTabs from "@/components/seat/SeatMandalaTabs";

export default function EnlightenTabs() {
  return (
    <SeatMandalaTabs
      label="Enlighten shelves"
      selectorHref="/enlighten"
      tabs={[
        { value: "journal", element: "water", label: "Journal", href: "/enlighten/journal" },
        { value: "mandala", element: "sky", label: "Mandala", href: "/enlighten/mandala" },
      ]}
    />
  );
}
