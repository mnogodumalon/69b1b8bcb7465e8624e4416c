// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { Fahrzeuge, Wartungen, Tankbelege, Fahrzeugkosten } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error(`File upload failed: ${res.status}`);
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      const val = clean[k];
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export class LivingAppsService {
  // --- FAHRZEUGE ---
  static async getFahrzeuge(): Promise<Fahrzeuge[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.FAHRZEUGE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Fahrzeuge[];
    return enrichLookupFields(records, 'fahrzeuge');
  }
  static async getFahrzeugeEntry(id: string): Promise<Fahrzeuge | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.FAHRZEUGE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Fahrzeuge;
    return enrichLookupFields([record], 'fahrzeuge')[0];
  }
  static async createFahrzeugeEntry(fields: Fahrzeuge['fields']) {
    return callApi('POST', `/apps/${APP_IDS.FAHRZEUGE}/records`, { fields });
  }
  static async updateFahrzeugeEntry(id: string, fields: Partial<Fahrzeuge['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.FAHRZEUGE}/records/${id}`, { fields });
  }
  static async deleteFahrzeugeEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.FAHRZEUGE}/records/${id}`);
  }

  // --- WARTUNGEN ---
  static async getWartungen(): Promise<Wartungen[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.WARTUNGEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Wartungen[];
    return enrichLookupFields(records, 'wartungen');
  }
  static async getWartungenEntry(id: string): Promise<Wartungen | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.WARTUNGEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as Wartungen;
    return enrichLookupFields([record], 'wartungen')[0];
  }
  static async createWartungenEntry(fields: Wartungen['fields']) {
    return callApi('POST', `/apps/${APP_IDS.WARTUNGEN}/records`, { fields });
  }
  static async updateWartungenEntry(id: string, fields: Partial<Wartungen['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.WARTUNGEN}/records/${id}`, { fields });
  }
  static async deleteWartungenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.WARTUNGEN}/records/${id}`);
  }

  // --- TANKBELEGE ---
  static async getTankbelege(): Promise<Tankbelege[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.TANKBELEGE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Tankbelege[];
    return enrichLookupFields(records, 'tankbelege');
  }
  static async getTankbelegeEntry(id: string): Promise<Tankbelege | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.TANKBELEGE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Tankbelege;
    return enrichLookupFields([record], 'tankbelege')[0];
  }
  static async createTankbelegeEntry(fields: Tankbelege['fields']) {
    return callApi('POST', `/apps/${APP_IDS.TANKBELEGE}/records`, { fields });
  }
  static async updateTankbelegeEntry(id: string, fields: Partial<Tankbelege['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.TANKBELEGE}/records/${id}`, { fields });
  }
  static async deleteTankbelegeEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.TANKBELEGE}/records/${id}`);
  }

  // --- FAHRZEUGKOSTEN ---
  static async getFahrzeugkosten(): Promise<Fahrzeugkosten[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.FAHRZEUGKOSTEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Fahrzeugkosten[];
    return enrichLookupFields(records, 'fahrzeugkosten');
  }
  static async getFahrzeugkostenEntry(id: string): Promise<Fahrzeugkosten | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.FAHRZEUGKOSTEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as Fahrzeugkosten;
    return enrichLookupFields([record], 'fahrzeugkosten')[0];
  }
  static async createFahrzeugkostenEntry(fields: Fahrzeugkosten['fields']) {
    return callApi('POST', `/apps/${APP_IDS.FAHRZEUGKOSTEN}/records`, { fields });
  }
  static async updateFahrzeugkostenEntry(id: string, fields: Partial<Fahrzeugkosten['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.FAHRZEUGKOSTEN}/records/${id}`, { fields });
  }
  static async deleteFahrzeugkostenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.FAHRZEUGKOSTEN}/records/${id}`);
  }

}