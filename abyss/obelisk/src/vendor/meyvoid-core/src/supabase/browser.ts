import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface BrowserEnv {
  url: string;
  anonKey: string;
}

/** Chunked cookie storage — shares session across subdomains, stays under ~4KB/cookie. */
export function chunkedCookieStorage(
  storageKey: string,
  cookieDomain: string | null,
  chunkSize = 3200,
): Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  const domainAttr = cookieDomain ? `; domain=${cookieDomain}` : "";

  function readCookie(name: string): string | null {
    if (typeof document === "undefined") return null;
    const match = document.cookie.match(
      new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"),
    );
    return match ? decodeURIComponent(match[1]) : null;
  }

  function writeCookie(name: string, value: string, maxAge = 60 * 60 * 24 * 30): void {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/${domainAttr}; max-age=${maxAge}; SameSite=Lax${secure}`;
  }

  function deleteCookie(name: string): void {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=; path=/${domainAttr}; max-age=0; SameSite=Lax${secure}`;
  }

  const countKey = () => `${storageKey}.n`;

  return {
    getItem(key: string): string | null {
      const count = readCookie(countKey());
      if (count) {
        let out = "";
        for (let i = 0; i < Number(count); i++) out += readCookie(`${key}.${i}`) ?? "";
        return out || null;
      }
      return readCookie(key);
    },
    setItem(key: string, value: string): void {
      const prev = readCookie(countKey());
      if (prev) for (let i = 0; i < Number(prev); i++) deleteCookie(`${key}.${i}`);
      deleteCookie(key);
      if (value.length <= chunkSize) {
        writeCookie(key, value);
        deleteCookie(countKey());
        return;
      }
      const parts = Math.ceil(value.length / chunkSize);
      for (let i = 0; i < parts; i++) writeCookie(`${key}.${i}`, value.slice(i * chunkSize, (i + 1) * chunkSize));
      writeCookie(countKey(), String(parts));
    },
    removeItem(key: string): void {
      const count = readCookie(countKey());
      if (count) for (let i = 0; i < Number(count); i++) deleteCookie(`${key}.${i}`);
      deleteCookie(countKey());
      deleteCookie(key);
    },
  };
}

export interface BrowserOptions extends BrowserEnv {
  storageKey?: string;
  cookieDomain?: string | null;
  detectSessionInUrl?: boolean;
}

function defaultCookieDomain(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname;
  // Share across subdomains in prod; null on localhost (localStorage fallback).
  if (host === "localhost" || host === "127.0.0.1") return null;
  const parts = host.split(".");
  if (parts.length >= 2) return `.${parts.slice(-2).join(".")}`;
  return null;
}

export function createSupabaseBrowser(options: BrowserOptions): SupabaseClient {
  const {
    url,
    anonKey,
    storageKey = "meyvoid-auth",
    cookieDomain = defaultCookieDomain(),
    detectSessionInUrl = true,
  } = options;
  const onDomain = cookieDomain !== null;
  return createClient(url, anonKey, {
    auth: {
      storageKey,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl,
      ...(onDomain ? { storage: chunkedCookieStorage(storageKey, cookieDomain) } : {}),
    },
  });
}
