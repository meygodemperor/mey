import { useState, useCallback } from "react";
import type { PokemonCardData } from "@/lib/pokemonApi";
import { searchCards } from "@/lib/pokemonApi";

export function usePokemonCard() {
  const [results, setResults] = useState<PokemonCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await searchCards(query, 1, 10);
      setResults(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search cards");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, loading, error, search };
}
