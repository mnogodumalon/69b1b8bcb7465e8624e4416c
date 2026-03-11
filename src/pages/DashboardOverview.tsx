import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichWartungen, enrichTankbelege, enrichFahrzeugkosten } from '@/lib/enrich';
import type { Fahrzeuge, Wartungen, Tankbelege, Fahrzeugkosten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Car, Wrench, Fuel, Receipt, Plus, ChevronRight, Trash2, Pencil, Calendar, Gauge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FahrzeugeDialog } from '@/components/dialogs/FahrzeugeDialog';
import { WartungenDialog } from '@/components/dialogs/WartungenDialog';
import { TankbelegeDialog } from '@/components/dialogs/TankbelegeDialog';
import { FahrzeugkostenDialog } from '@/components/dialogs/FahrzeugkostenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardOverview() {
  const {
    fahrzeuge, wartungen, tankbelege, fahrzeugkosten,
    fahrzeugeMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedWartungen = enrichWartungen(wartungen, { fahrzeugeMap });
  const enrichedTankbelege = enrichTankbelege(tankbelege, { fahrzeugeMap });
  const enrichedFahrzeugkosten = enrichFahrzeugkosten(fahrzeugkosten, { fahrzeugeMap });

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'wartungen' | 'tankbelege' | 'kosten'>('wartungen');

  // Dialog states
  const [fahrzeugDialog, setFahrzeugDialog] = useState(false);
  const [editFahrzeug, setEditFahrzeug] = useState<Fahrzeuge | null>(null);
  const [wartungDialog, setWartungDialog] = useState(false);
  const [editWartung, setEditWartung] = useState<Wartungen | null>(null);
  const [tankDialog, setTankDialog] = useState(false);
  const [editTank, setEditTank] = useState<Tankbelege | null>(null);
  const [kostenDialog, setKostenDialog] = useState(false);
  const [editKosten, setEditKosten] = useState<Fahrzeugkosten | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string } | null>(null);

  const selectedVehicle = useMemo(
    () => fahrzeuge.find(f => f.record_id === selectedVehicleId) ?? (fahrzeuge.length > 0 ? fahrzeuge[0] : null),
    [fahrzeuge, selectedVehicleId]
  );

  const effectiveVehicleId = selectedVehicle?.record_id ?? null;

  const vehicleWartungen = useMemo(() =>
    enrichedWartungen
      .filter(w => extractRecordId(w.fields.fahrzeug) === effectiveVehicleId)
      .sort((a, b) => (b.fields.wartungsdatum ?? '').localeCompare(a.fields.wartungsdatum ?? '')),
    [enrichedWartungen, effectiveVehicleId]
  );

  const vehicleTankbelege = useMemo(() =>
    enrichedTankbelege
      .filter(t => extractRecordId(t.fields.fahrzeug_tank) === effectiveVehicleId)
      .sort((a, b) => (b.fields.tankdatum ?? '').localeCompare(a.fields.tankdatum ?? '')),
    [enrichedTankbelege, effectiveVehicleId]
  );

  const vehicleKosten = useMemo(() =>
    enrichedFahrzeugkosten
      .filter(k => extractRecordId(k.fields.fahrzeug_kosten) === effectiveVehicleId)
      .sort((a, b) => (b.fields.kostendatum ?? '').localeCompare(a.fields.kostendatum ?? '')),
    [enrichedFahrzeugkosten, effectiveVehicleId]
  );

  const totalWartungskosten = useMemo(() =>
    vehicleWartungen.reduce((s, w) => s + (w.fields.kosten_wartung ?? 0), 0),
    [vehicleWartungen]
  );

  const totalTankkosten = useMemo(() =>
    vehicleTankbelege.reduce((s, t) => s + (t.fields.gesamtpreis ?? 0), 0),
    [vehicleTankbelege]
  );

  const totalSonstigeKosten = useMemo(() =>
    vehicleKosten.reduce((s, k) => s + (k.fields.betrag ?? 0), 0),
    [vehicleKosten]
  );

  const kostenChartData = useMemo(() => {
    const byType: Record<string, number> = {};
    vehicleKosten.forEach(k => {
      const label = k.fields.kostenart?.label ?? 'Sonstige';
      byType[label] = (byType[label] ?? 0) + (k.fields.betrag ?? 0);
    });
    return Object.entries(byType).map(([name, value]) => ({ name, value }));
  }, [vehicleKosten]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'fahrzeug') {
        await LivingAppsService.deleteFahrzeugeEntry(deleteTarget.id);
        if (selectedVehicleId === deleteTarget.id) setSelectedVehicleId(null);
      } else if (deleteTarget.type === 'wartung') {
        await LivingAppsService.deleteWartungenEntry(deleteTarget.id);
      } else if (deleteTarget.type === 'tank') {
        await LivingAppsService.deleteTankbelegeEntry(deleteTarget.id);
      } else if (deleteTarget.type === 'kosten') {
        await LivingAppsService.deleteFahrzeugkostenEntry(deleteTarget.id);
      }
      fetchAll();
    } finally {
      setDeleteTarget(null);
    }
  }, [deleteTarget, fetchAll, selectedVehicleId]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const kraftstoffColors: Record<string, string> = {
    diesel: 'bg-yellow-100 text-yellow-800',
    elektro: 'bg-green-100 text-green-800',
    benzin: 'bg-blue-100 text-blue-800',
    hybrid: 'bg-teal-100 text-teal-800',
    erdgas: 'bg-purple-100 text-purple-800',
    autogas: 'bg-orange-100 text-orange-800',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fahrzeugverwaltung</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {fahrzeuge.length} {fahrzeuge.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'} verwaltet
          </p>
        </div>
        <Button onClick={() => { setEditFahrzeug(null); setFahrzeugDialog(true); }} className="gap-2 shrink-0">
          <Plus size={16} />
          Fahrzeug hinzufügen
        </Button>
      </div>

      {fahrzeuge.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 border border-dashed rounded-2xl">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Car size={28} className="text-primary" />
          </div>
          <div className="text-center">
            <h3 className="font-semibold text-foreground">Keine Fahrzeuge vorhanden</h3>
            <p className="text-sm text-muted-foreground mt-1">Fügen Sie Ihr erstes Fahrzeug hinzu.</p>
          </div>
          <Button onClick={() => { setEditFahrzeug(null); setFahrzeugDialog(true); }}>
            <Plus size={16} className="mr-2" />
            Fahrzeug hinzufügen
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Vehicle List */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1 mb-3">Fahrzeuge</h2>
            {fahrzeuge.map(v => {
              const isSelected = v.record_id === (effectiveVehicleId);
              const wCount = wartungen.filter(w => extractRecordId(w.fields.fahrzeug) === v.record_id).length;
              const tCount = tankbelege.filter(t => extractRecordId(t.fields.fahrzeug_tank) === v.record_id).length;
              const kfzKey = v.fields.kraftstoffart?.key ?? '';
              return (
                <div
                  key={v.record_id}
                  onClick={() => setSelectedVehicleId(v.record_id)}
                  className={`relative rounded-2xl border p-4 cursor-pointer transition-all group ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <Car size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm truncate">
                          {v.fields.marke} {v.fields.modell}
                        </p>
                        {isSelected && <ChevronRight size={14} className="text-primary shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{v.fields.kennzeichen ?? '—'}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {v.fields.kraftstoffart && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${kraftstoffColors[kfzKey] ?? 'bg-muted text-muted-foreground'}`}>
                            {v.fields.kraftstoffart.label}
                          </span>
                        )}
                        {v.fields.kilometerstand != null && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Gauge size={11} />
                            {v.fields.kilometerstand.toLocaleString('de-DE')} km
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Wrench size={11} />{wCount} Wartung{wCount !== 1 ? 'en' : ''}</span>
                        <span className="flex items-center gap-1"><Fuel size={11} />{tCount} Tankbeleg{tCount !== 1 ? 'e' : ''}</span>
                      </div>
                    </div>
                  </div>
                  {/* Edit/Delete on hover */}
                  <div className="absolute top-3 right-3 hidden group-hover:flex gap-1">
                    <button
                      onClick={e => { e.stopPropagation(); setEditFahrzeug(v); setFahrzeugDialog(true); }}
                      className="p-1.5 rounded-lg bg-background border hover:bg-accent transition-colors"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); setDeleteTarget({ type: 'fahrzeug', id: v.record_id }); }}
                      className="p-1.5 rounded-lg bg-background border hover:bg-destructive/10 text-destructive transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Vehicle Detail */}
          {selectedVehicle && (
            <div className="space-y-5">
              {/* Vehicle Header */}
              <div className="rounded-2xl border bg-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold">
                      {selectedVehicle.fields.marke} {selectedVehicle.fields.modell}
                    </h2>
                    <p className="text-muted-foreground text-sm mt-0.5">{selectedVehicle.fields.kennzeichen}</p>
                    {selectedVehicle.fields.fahrgestellnummer && (
                      <p className="text-xs text-muted-foreground mt-1">FIN: {selectedVehicle.fields.fahrgestellnummer}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {selectedVehicle.fields.erstzulassung && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                        <Calendar size={11} />
                        Erstzulassung: {formatDate(selectedVehicle.fields.erstzulassung)}
                      </p>
                    )}
                    {selectedVehicle.fields.farbe && (
                      <p className="text-xs text-muted-foreground mt-1">Farbe: {selectedVehicle.fields.farbe}</p>
                    )}
                  </div>
                </div>

                {/* KPI Row */}
                <div className="grid grid-cols-3 gap-3 mt-5">
                  <div className="rounded-xl bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Wartungskosten</p>
                    <p className="text-lg font-bold mt-0.5">{formatCurrency(totalWartungskosten)}</p>
                    <p className="text-xs text-muted-foreground">{vehicleWartungen.length} Einträge</p>
                  </div>
                  <div className="rounded-xl bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Tankkosten</p>
                    <p className="text-lg font-bold mt-0.5">{formatCurrency(totalTankkosten)}</p>
                    <p className="text-xs text-muted-foreground">{vehicleTankbelege.length} Einträge</p>
                  </div>
                  <div className="rounded-xl bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Sonstige Kosten</p>
                    <p className="text-lg font-bold mt-0.5">{formatCurrency(totalSonstigeKosten)}</p>
                    <p className="text-xs text-muted-foreground">{vehicleKosten.length} Einträge</p>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="rounded-2xl border bg-card overflow-hidden">
                <div className="flex border-b">
                  {[
                    { key: 'wartungen', label: 'Wartungen', icon: Wrench, count: vehicleWartungen.length },
                    { key: 'tankbelege', label: 'Tankbelege', icon: Fuel, count: vehicleTankbelege.length },
                    { key: 'kosten', label: 'Kosten', icon: Receipt, count: vehicleKosten.length },
                  ].map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as typeof activeTab)}
                      className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors flex-1 justify-center ${
                        activeTab === tab.key
                          ? 'border-primary text-primary'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <tab.icon size={14} />
                      <span className="hidden sm:inline">{tab.label}</span>
                      <Badge variant="secondary" className="text-xs h-5 px-1.5">{tab.count}</Badge>
                    </button>
                  ))}
                </div>

                <div className="p-4">
                  {/* Wartungen Tab */}
                  {activeTab === 'wartungen' && (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button size="sm" onClick={() => { setEditWartung(null); setWartungDialog(true); }} className="gap-2">
                          <Plus size={14} />
                          Wartung erfassen
                        </Button>
                      </div>
                      {vehicleWartungen.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                          Keine Wartungen für dieses Fahrzeug.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {vehicleWartungen.map(w => (
                            <div key={w.record_id} className="flex items-center gap-3 rounded-xl border p-3 group hover:bg-accent/20 transition-colors">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <Wrench size={14} className="text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-sm">{w.fields.wartungsart?.label ?? 'Wartung'}</span>
                                  {w.fields.werkstatt && <span className="text-xs text-muted-foreground">· {w.fields.werkstatt}</span>}
                                </div>
                                <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                                  {w.fields.wartungsdatum && (
                                    <span className="flex items-center gap-1"><Calendar size={11} />{formatDate(w.fields.wartungsdatum)}</span>
                                  )}
                                  {w.fields.kilometerstand_wartung != null && (
                                    <span className="flex items-center gap-1"><Gauge size={11} />{w.fields.kilometerstand_wartung.toLocaleString('de-DE')} km</span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                {w.fields.kosten_wartung != null && (
                                  <p className="font-semibold text-sm">{formatCurrency(w.fields.kosten_wartung)}</p>
                                )}
                                <div className="hidden group-hover:flex gap-1 mt-1 justify-end">
                                  <button
                                    onClick={() => { setEditWartung(w); setWartungDialog(true); }}
                                    className="p-1 rounded hover:bg-accent transition-colors"
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  <button
                                    onClick={() => setDeleteTarget({ type: 'wartung', id: w.record_id })}
                                    className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tankbelege Tab */}
                  {activeTab === 'tankbelege' && (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button size="sm" onClick={() => { setEditTank(null); setTankDialog(true); }} className="gap-2">
                          <Plus size={14} />
                          Tankbeleg erfassen
                        </Button>
                      </div>
                      {vehicleTankbelege.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                          Keine Tankbelege für dieses Fahrzeug.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {vehicleTankbelege.map(t => (
                            <div key={t.record_id} className="flex items-center gap-3 rounded-xl border p-3 group hover:bg-accent/20 transition-colors">
                              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                                <Fuel size={14} className="text-green-700" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-sm">
                                    {t.fields.liter != null ? `${t.fields.liter} L` : 'Tankbeleg'}
                                  </span>
                                  {t.fields.tankstelle && <span className="text-xs text-muted-foreground">· {t.fields.tankstelle}</span>}
                                  {t.fields.vollbetankung && (
                                    <Badge variant="outline" className="text-xs h-5">Vollbetankung</Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                                  {t.fields.tankdatum && (
                                    <span className="flex items-center gap-1"><Calendar size={11} />{formatDate(t.fields.tankdatum)}</span>
                                  )}
                                  {t.fields.preis_pro_liter != null && (
                                    <span>{t.fields.preis_pro_liter.toFixed(3)} €/L</span>
                                  )}
                                  {t.fields.kilometerstand_tank != null && (
                                    <span className="flex items-center gap-1"><Gauge size={11} />{t.fields.kilometerstand_tank.toLocaleString('de-DE')} km</span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                {t.fields.gesamtpreis != null && (
                                  <p className="font-semibold text-sm">{formatCurrency(t.fields.gesamtpreis)}</p>
                                )}
                                <div className="hidden group-hover:flex gap-1 mt-1 justify-end">
                                  <button
                                    onClick={() => { setEditTank(t); setTankDialog(true); }}
                                    className="p-1 rounded hover:bg-accent transition-colors"
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  <button
                                    onClick={() => setDeleteTarget({ type: 'tank', id: t.record_id })}
                                    className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Kosten Tab */}
                  {activeTab === 'kosten' && (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button size="sm" onClick={() => { setEditKosten(null); setKostenDialog(true); }} className="gap-2">
                          <Plus size={14} />
                          Kosten erfassen
                        </Button>
                      </div>
                      {vehicleKosten.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                          Keine Kosteneinträge für dieses Fahrzeug.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {kostenChartData.length > 0 && (
                            <div className="rounded-xl border p-4 bg-muted/20">
                              <p className="text-xs font-medium text-muted-foreground mb-3">Kostenverteilung</p>
                              <ResponsiveContainer width="100%" height={160}>
                                <BarChart data={kostenChartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                                  <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}
                                    formatter={(v: number) => [formatCurrency(v), 'Betrag']}
                                  />
                                  <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                          <div className="space-y-2">
                            {vehicleKosten.map(k => (
                              <div key={k.record_id} className="flex items-center gap-3 rounded-xl border p-3 group hover:bg-accent/20 transition-colors">
                                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                                  <Receipt size={14} className="text-orange-700" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-medium text-sm">{k.fields.kostenart?.label ?? 'Sonstige'}</span>
                                    {k.fields.beschreibung_kosten && (
                                      <span className="text-xs text-muted-foreground truncate max-w-[200px]">· {k.fields.beschreibung_kosten}</span>
                                    )}
                                  </div>
                                  {k.fields.kostendatum && (
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                      <Calendar size={11} />{formatDate(k.fields.kostendatum)}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  {k.fields.betrag != null && (
                                    <p className="font-semibold text-sm">{formatCurrency(k.fields.betrag)}</p>
                                  )}
                                  <div className="hidden group-hover:flex gap-1 mt-1 justify-end">
                                    <button
                                      onClick={() => { setEditKosten(k); setKostenDialog(true); }}
                                      className="p-1 rounded hover:bg-accent transition-colors"
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      onClick={() => setDeleteTarget({ type: 'kosten', id: k.record_id })}
                                      className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fahrzeug Dialog */}
      <FahrzeugeDialog
        open={fahrzeugDialog}
        onClose={() => { setFahrzeugDialog(false); setEditFahrzeug(null); }}
        onSubmit={async (fields) => {
          if (editFahrzeug) {
            await LivingAppsService.updateFahrzeugeEntry(editFahrzeug.record_id, fields);
          } else {
            await LivingAppsService.createFahrzeugeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editFahrzeug?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Fahrzeuge']}
      />

      {/* Wartungen Dialog */}
      <WartungenDialog
        open={wartungDialog}
        onClose={() => { setWartungDialog(false); setEditWartung(null); }}
        onSubmit={async (fields) => {
          if (editWartung) {
            await LivingAppsService.updateWartungenEntry(editWartung.record_id, fields);
          } else {
            const fahrzeugUrl = effectiveVehicleId
              ? createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId)
              : undefined;
            await LivingAppsService.createWartungenEntry({ ...fields, fahrzeug: fahrzeugUrl });
          }
          fetchAll();
        }}
        defaultValues={
          editWartung
            ? editWartung.fields
            : effectiveVehicleId
              ? { fahrzeug: createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId) }
              : undefined
        }
        fahrzeugeList={fahrzeuge}
        enablePhotoScan={AI_PHOTO_SCAN['Wartungen']}
      />

      {/* Tankbelege Dialog */}
      <TankbelegeDialog
        open={tankDialog}
        onClose={() => { setTankDialog(false); setEditTank(null); }}
        onSubmit={async (fields) => {
          if (editTank) {
            await LivingAppsService.updateTankbelegeEntry(editTank.record_id, fields);
          } else {
            const fahrzeugUrl = effectiveVehicleId
              ? createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId)
              : undefined;
            await LivingAppsService.createTankbelegeEntry({ ...fields, fahrzeug_tank: fahrzeugUrl });
          }
          fetchAll();
        }}
        defaultValues={
          editTank
            ? editTank.fields
            : effectiveVehicleId
              ? { fahrzeug_tank: createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId) }
              : undefined
        }
        fahrzeugeList={fahrzeuge}
        enablePhotoScan={AI_PHOTO_SCAN['Tankbelege']}
      />

      {/* Fahrzeugkosten Dialog */}
      <FahrzeugkostenDialog
        open={kostenDialog}
        onClose={() => { setKostenDialog(false); setEditKosten(null); }}
        onSubmit={async (fields) => {
          if (editKosten) {
            await LivingAppsService.updateFahrzeugkostenEntry(editKosten.record_id, fields);
          } else {
            const fahrzeugUrl = effectiveVehicleId
              ? createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId)
              : undefined;
            await LivingAppsService.createFahrzeugkostenEntry({ ...fields, fahrzeug_kosten: fahrzeugUrl });
          }
          fetchAll();
        }}
        defaultValues={
          editKosten
            ? editKosten.fields
            : effectiveVehicleId
              ? { fahrzeug_kosten: createRecordUrl(APP_IDS.FAHRZEUGE, effectiveVehicleId) }
              : undefined
        }
        fahrzeugeList={fahrzeuge}
        enablePhotoScan={AI_PHOTO_SCAN['Fahrzeugkosten']}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description="Möchten Sie diesen Eintrag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
