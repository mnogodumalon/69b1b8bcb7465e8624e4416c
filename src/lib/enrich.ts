import type { EnrichedFahrzeugkosten, EnrichedTankbelege, EnrichedWartungen } from '@/types/enriched';
import type { Fahrzeuge, Fahrzeugkosten, Tankbelege, Wartungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WartungenMaps {
  fahrzeugeMap: Map<string, Fahrzeuge>;
}

export function enrichWartungen(
  wartungen: Wartungen[],
  maps: WartungenMaps
): EnrichedWartungen[] {
  return wartungen.map(r => ({
    ...r,
    fahrzeugName: resolveDisplay(r.fields.fahrzeug, maps.fahrzeugeMap, 'marke'),
  }));
}

interface TankbelegeMaps {
  fahrzeugeMap: Map<string, Fahrzeuge>;
}

export function enrichTankbelege(
  tankbelege: Tankbelege[],
  maps: TankbelegeMaps
): EnrichedTankbelege[] {
  return tankbelege.map(r => ({
    ...r,
    fahrzeug_tankName: resolveDisplay(r.fields.fahrzeug_tank, maps.fahrzeugeMap, 'marke'),
  }));
}

interface FahrzeugkostenMaps {
  fahrzeugeMap: Map<string, Fahrzeuge>;
}

export function enrichFahrzeugkosten(
  fahrzeugkosten: Fahrzeugkosten[],
  maps: FahrzeugkostenMaps
): EnrichedFahrzeugkosten[] {
  return fahrzeugkosten.map(r => ({
    ...r,
    fahrzeug_kostenName: resolveDisplay(r.fields.fahrzeug_kosten, maps.fahrzeugeMap, 'marke'),
  }));
}
