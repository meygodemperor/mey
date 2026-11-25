import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePokemonCard } from "@/hooks/usePokemonCard";
import type { PokemonCardData } from "@/lib/pokemonApi";
import { Search, Loader2 } from "lucide-react";

interface CardSearchDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (card: PokemonCardData) => void;
}

export function CardSearchDialog({ open, onClose, onSelect }: CardSearchDialogProps) {
  const [query, setQuery] = useState("");
  const { results, loading, error, search } = usePokemonCard();

  if (!open) return null;

  const handleSearch = () => {
    search(`name:"${query}"`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-lg rounded-lg border border-border bg-crucible-card p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-heading text-sm uppercase tracking-wider text-muted-foreground">
            Search Pokémon Cards
          </h3>
          <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="mb-3 flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pokémon name..."
            className="flex-1 text-sm"
            autoFocus
          />
          <Button size="sm" onClick={handleSearch} disabled={loading} className="gap-1">
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
            Search
          </Button>
        </div>
        {error && <p className="mb-2 text-xs text-crucible-no">{error}</p>}
        <ScrollArea className="max-h-64">
          {results.length === 0 && !loading && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Type a Pokémon name and press Search
            </p>
          )}
          <div className="space-y-1">
            {results.map((card) => (
              <button
                key={card.id}
                className="flex w-full items-center gap-3 rounded p-2 text-left transition-colors hover:bg-crucible-surface"
                onClick={() => onSelect(card)}
              >
                {card.images?.small && (
                  <img
                    src={card.images.small}
                    alt={card.name}
                    className="h-14 w-10 rounded object-cover"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{card.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {card.set?.name} • {card.rarity} • {card.number}
                  </p>
                  {card.types && (
                    <p className="text-xs text-crucible-accent">{card.types.join(" / ")}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
