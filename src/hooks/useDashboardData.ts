import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Fahrzeuge, Wartungen, Tankbelege, Fahrzeugkosten } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [fahrzeuge, setFahrzeuge] = useState<Fahrzeuge[]>([]);
  const [wartungen, setWartungen] = useState<Wartungen[]>([]);
  const [tankbelege, setTankbelege] = useState<Tankbelege[]>([]);
  const [fahrzeugkosten, setFahrzeugkosten] = useState<Fahrzeugkosten[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [fahrzeugeData, wartungenData, tankbelegeData, fahrzeugkostenData] = await Promise.all([
        LivingAppsService.getFahrzeuge(),
        LivingAppsService.getWartungen(),
        LivingAppsService.getTankbelege(),
        LivingAppsService.getFahrzeugkosten(),
      ]);
      setFahrzeuge(fahrzeugeData);
      setWartungen(wartungenData);
      setTankbelege(tankbelegeData);
      setFahrzeugkosten(fahrzeugkostenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const fahrzeugeMap = useMemo(() => {
    const m = new Map<string, Fahrzeuge>();
    fahrzeuge.forEach(r => m.set(r.record_id, r));
    return m;
  }, [fahrzeuge]);

  return { fahrzeuge, setFahrzeuge, wartungen, setWartungen, tankbelege, setTankbelege, fahrzeugkosten, setFahrzeugkosten, loading, error, fetchAll, fahrzeugeMap };
}