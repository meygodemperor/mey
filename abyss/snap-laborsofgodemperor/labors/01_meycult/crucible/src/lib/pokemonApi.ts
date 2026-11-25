const BASE_URL = "https://api.pokemontcg.io/v2";

let apiKey: string | undefined;

export function setPokemonApiKey(key: string) {
  apiKey = key;
}

async function fetchApi<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (apiKey) {
    headers["X-Api-Key"] = apiKey;
  }
  const res = await fetch(`${BASE_URL}${path}`, { headers });
  if (!res.ok) {
    throw new Error(`Pokemon TCG API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface PokemonCardData {
  id: string;
  name: string;
  supertype: string;
  subtypes: string[];
  hp?: string;
  types?: string[];
  evolvesFrom?: string;
  evolvesTo?: string[];
  rules?: string[];
  abilities?: { name: string; text: string; type: string }[];
  attacks?: { cost: string[]; name: string; text: string; damage: string; convertedEnergyCost: number }[];
  weaknesses?: { type: string; value: string }[];
  resistances?: { type: string; value: string }[];
  retreatCost?: string[];
  convertedRetreatCost?: number;
  flavorText?: string;
  nationalPokedexNumbers?: number[];
  rarity?: string;
  artist?: string;
  number: string;
  set: {
    id: string;
    name: string;
    series: string;
    printedTotal: number;
    total: number;
    releaseDate: string;
    images: {
      symbol: string;
      logo: string;
    };
  };
  images: {
    small: string;
    large: string;
  };
  regulationMark?: string;
}

export interface PokemonSetData {
  id: string;
  name: string;
  series: string;
  printedTotal: number;
  total: number;
  releaseDate: string;
  images: {
    symbol: string;
    logo: string;
  };
}

export interface SearchResult {
  data: PokemonCardData[];
  page: number;
  pageSize: number;
  count: number;
  totalCount: number;
}

export async function searchCards(query: string, page = 1, pageSize = 20): Promise<SearchResult> {
  const q = encodeURIComponent(query);
  return fetchApi<SearchResult>(`/cards?q=${q}&page=${page}&pageSize=${pageSize}&orderBy=name`);
}

export async function getCard(id: string): Promise<{ data: PokemonCardData }> {
  return fetchApi<{ data: PokemonCardData }>(`/cards/${id}`);
}

export async function getSet(id: string): Promise<{ data: PokemonSetData }> {
  return fetchApi<{ data: PokemonSetData }>(`/sets/${id}`);
}

export async function searchCardByName(name: string, setName?: string): Promise<PokemonCardData[]> {
  let query = `name:"${name}"`;
  if (setName) {
    query += ` set.name:"${setName}"`;
  }
  const result = await searchCards(query, 1, 5);
  return result.data;
}

export async function searchPokemonByNameAndSet(name: string, setId: string): Promise<PokemonCardData | null> {
  const query = `name:"${name}" set.id:${setId}`;
  const result = await searchCards(query, 1, 1);
  return result.data[0] || null;
}
