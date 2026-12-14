export type GeoPoint = {
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
};

const US_ZIP = /^\d{5}(?:-\d{4})?$/;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

/** Normalise UK postcodes for lookup. */
function normalisePostcode(postcode: string): string {
  return postcode.trim().toUpperCase().replace(/\s+/g, " ");
}

export function isUsZip(value: string): boolean {
  return US_ZIP.test(value.trim());
}

function isUnitedStates(country: string): boolean {
  return /^(us|usa|united states|united states of america)$/i.test(country.trim());
}

function isUnitedKingdom(country: string): boolean {
  return /^(uk|gb|united kingdom|great britain)$/i.test(country.trim());
}

/**
 * Resolve coordinates from a postcode or city anywhere.
 * A 5-digit code is treated as a US ZIP only when the country says so.
 * A UK postcode is recognised by its shape. Other places go to Nominatim as written.
 * Returns null when lookup fails; callers should still save the text location.
 */
export async function geocodeLocation(input: {
  postcode?: string | null;
  city?: string | null;
  country?: string | null;
}): Promise<GeoPoint | null> {
  const country = input.country?.trim() ?? "";
  const code = input.postcode?.trim();
  if (code) {
    if (UK_POSTCODE.test(code) && (!country || isUnitedKingdom(country))) {
      const uk = await geocodeUkPostcode(code);
      if (uk) return uk;
    }
    if (isUsZip(code) && isUnitedStates(country)) {
      const us = await geocodeUsZip(code);
      if (us) return us;
    }
    const asPlace = await geocodeNominatim(country ? `${code}, ${country}` : code);
    if (asPlace) return asPlace;
  }

  const city = input.city?.trim();
  if (city) {
    return geocodeNominatim(country ? `${city}, ${country}` : city);
  }

  return null;
}

async function geocodeUsZip(zip: string): Promise<GeoPoint | null> {
  try {
    const digits = zip.trim().slice(0, 5);
    const res = await fetch(`https://api.zippopotam.us/us/${digits}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      places?: { latitude: string; longitude: string; "place name"?: string; "state abbreviation"?: string }[];
    };
    const place = data.places?.[0];
    if (!place) return null;
    return {
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      city: place["place name"],
      country: "United States",
    };
  } catch {
    return null;
  }
}

async function geocodeUkPostcode(postcode: string): Promise<GeoPoint | null> {
  try {
    const encoded = encodeURIComponent(normalisePostcode(postcode));
    const res = await fetch(`https://api.postcodes.io/postcodes/${encoded}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      result?: {
        latitude: number;
        longitude: number;
        admin_district?: string;
        country?: string;
      };
    };
    if (!data.result) return null;
    return {
      latitude: data.result.latitude,
      longitude: data.result.longitude,
      city: data.result.admin_district,
      country: data.result.country,
    };
  } catch {
    return null;
  }
}

async function geocodeNominatim(query: string): Promise<GeoPoint | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");
    const res = await fetch(url, {
      headers: { "User-Agent": "FreelanceNearMe/3.0" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { lat: string; lon: string }[];
    if (!rows[0]) return null;
    return {
      latitude: Number(rows[0].lat),
      longitude: Number(rows[0].lon),
    };
  } catch {
    return null;
  }
}

/** Haversine distance in miles (fallback when earthdistance raw SQL is not used). */
export function distanceMiles(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistanceMiles(miles: number): string {
  if (miles < 1) return "Less than 1 mile away";
  return `${Math.round(miles)} miles away`;
}
