"use client";

import { useEffect, useState } from "react";

export const COUNTRY_COOKIE = "aa_country";

export function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]!) : undefined;
}

export function writeCookie(name: string, value: string, days = 365) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax`;
}

/** The visitor's country (set by the proxy from edge geolocation, or chosen by the user). */
export function useCountry(fallback?: string): string | undefined {
  const [country, setCountry] = useState<string | undefined>(fallback);
  useEffect(() => {
    const read = () => setCountry(readCookie(COUNTRY_COOKIE) ?? fallback);
    read();
    window.addEventListener("aa:country", read);
    return () => window.removeEventListener("aa:country", read);
  }, [fallback]);
  return country;
}
