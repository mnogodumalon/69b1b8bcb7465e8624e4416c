// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Fahrzeuge {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    marke?: string;
    modell?: string;
    kennzeichen?: string;
    fahrgestellnummer?: string;
    erstzulassung?: string; // Format: YYYY-MM-DD oder ISO String
    kilometerstand?: number;
    farbe?: string;
    kraftstoffart?: LookupValue;
    notizen?: string;
  };
}

export interface Wartungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    fahrzeug?: string; // applookup -> URL zu 'Fahrzeuge' Record
    wartungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    kilometerstand_wartung?: number;
    wartungsart?: LookupValue;
    werkstatt?: string;
    kosten_wartung?: number;
    beschreibung_wartung?: string;
  };
}

export interface Tankbelege {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    fahrzeug_tank?: string; // applookup -> URL zu 'Fahrzeuge' Record
    tankdatum?: string; // Format: YYYY-MM-DD oder ISO String
    kilometerstand_tank?: number;
    liter?: number;
    preis_pro_liter?: number;
    gesamtpreis?: number;
    tankstelle?: string;
    vollbetankung?: boolean;
    notizen_tank?: string;
  };
}

export interface Fahrzeugkosten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    fahrzeug_kosten?: string; // applookup -> URL zu 'Fahrzeuge' Record
    kostenart?: LookupValue;
    kostendatum?: string; // Format: YYYY-MM-DD oder ISO String
    betrag?: number;
    beschreibung_kosten?: string;
  };
}

export const APP_IDS = {
  FAHRZEUGE: '69b1b815fc6813ff0fdd3819',
  WARTUNGEN: '69b1b81dd90904b986db7a68',
  TANKBELEGE: '69b1b81e8516b1dc3a767e13',
  FAHRZEUGKOSTEN: '69b1b81eace83478088d411b',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  fahrzeuge: {
    kraftstoffart: [{ key: "diesel", label: "Diesel" }, { key: "elektro", label: "Elektro" }, { key: "benzin", label: "Benzin" }, { key: "hybrid", label: "Hybrid" }, { key: "erdgas", label: "Erdgas (CNG)" }, { key: "autogas", label: "Autogas (LPG)" }],
  },
  wartungen: {
    wartungsart: [{ key: "oelwechsel", label: "Ölwechsel" }, { key: "reifenwechsel", label: "Reifenwechsel" }, { key: "inspektion", label: "Inspektion" }, { key: "tuev", label: "TÜV/HU" }, { key: "reparatur", label: "Reparatur" }, { key: "sonstige", label: "Sonstige" }],
  },
  fahrzeugkosten: {
    kostenart: [{ key: "versicherung", label: "Versicherung" }, { key: "kfz_steuer", label: "Kfz-Steuer" }, { key: "reparatur", label: "Reparatur" }, { key: "reifen", label: "Reifen" }, { key: "zubehoer", label: "Zubehör" }, { key: "parkgebuehren", label: "Parkgebühren" }, { key: "maut", label: "Maut" }, { key: "sonstige", label: "Sonstige" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'fahrzeuge': {
    'marke': 'string/text',
    'modell': 'string/text',
    'kennzeichen': 'string/text',
    'fahrgestellnummer': 'string/text',
    'erstzulassung': 'date/date',
    'kilometerstand': 'number',
    'farbe': 'string/text',
    'kraftstoffart': 'lookup/select',
    'notizen': 'string/textarea',
  },
  'wartungen': {
    'fahrzeug': 'applookup/select',
    'wartungsdatum': 'date/date',
    'kilometerstand_wartung': 'number',
    'wartungsart': 'lookup/select',
    'werkstatt': 'string/text',
    'kosten_wartung': 'number',
    'beschreibung_wartung': 'string/textarea',
  },
  'tankbelege': {
    'fahrzeug_tank': 'applookup/select',
    'tankdatum': 'date/date',
    'kilometerstand_tank': 'number',
    'liter': 'number',
    'preis_pro_liter': 'number',
    'gesamtpreis': 'number',
    'tankstelle': 'string/text',
    'vollbetankung': 'bool',
    'notizen_tank': 'string/textarea',
  },
  'fahrzeugkosten': {
    'fahrzeug_kosten': 'applookup/select',
    'kostenart': 'lookup/select',
    'kostendatum': 'date/date',
    'betrag': 'number',
    'beschreibung_kosten': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateFahrzeuge = StripLookup<Fahrzeuge['fields']>;
export type CreateWartungen = StripLookup<Wartungen['fields']>;
export type CreateTankbelege = StripLookup<Tankbelege['fields']>;
export type CreateFahrzeugkosten = StripLookup<Fahrzeugkosten['fields']>;