import type { Fahrzeugkosten, Tankbelege, Wartungen } from './app';

export type EnrichedWartungen = Wartungen & {
  fahrzeugName: string;
};

export type EnrichedTankbelege = Tankbelege & {
  fahrzeug_tankName: string;
};

export type EnrichedFahrzeugkosten = Fahrzeugkosten & {
  fahrzeug_kostenName: string;
};
