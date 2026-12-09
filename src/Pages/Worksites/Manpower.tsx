import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import SiteSectionNav from '../../Components/Dashboard/SiteSectionNav';
import KpiCard from '../../Components/Planning/PlanReception/KpiCard';
import ManpowerModal from '../../Components/Worksites/Manpower/ManpowerModal';
import { siteService } from '../../services/siteService';
import { manpowerService } from '../../services/manpowerService';
import {
  createEmptyManpowerForm,
  WORKFORCE_TRADE_LABELS,
  type ManpowerFormValues,
  type ManpowerInput,
  type ManpowerRecord,
  type WorkforceTrade,
} from './manpower.types';

export default function Manpower() {
  const { id = '' } = useParams<{ id: string }>();
  const [siteName, setSiteName] = useState('Chargement du chantier…');
  const [records, setRecords] = useState<ManpowerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<ManpowerFormValues>(() => createEmptyManpowerForm());

  const load = useCallback(async () => {
    const [site, manpower] = await Promise.all([siteService.getSite(id), manpowerService.list(id)]);
    setSiteName(site.name);
    setRecords(manpower);
  }, [id]);

  useEffect(() => {
    let active = true;
    Promise.all([siteService.getSite(id), manpowerService.list(id)])
      .then(([site, manpower]) => {
        if (!active) return;
        setSiteName(site.name);
        setRecords(manpower);
        setError(null);
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Impossible de charger les données MO.');
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try { await load(); } catch (err) { setError(err instanceof Error ? err.message : 'Impossible de charger les données MO.'); } finally { setLoading(false); }
  };

  const grouped = useMemo(() => {
    const map = new Map<WorkforceTrade, { planned: number; realized: number; employees: number }>();
    records.forEach(record => {
      const current = map.get(record.trade) ?? { planned: 0, realized: 0, employees: 0 };
      current.planned += record.plannedHours;
      current.realized += record.realizedHours;
      current.employees = Math.max(current.employees, record.employees);
      map.set(record.trade, current);
    });
    return Array.from(map.entries()).map(([trade, values]) => ({ trade, label: WORKFORCE_TRADE_LABELS[trade], ...values }));
  }, [records]);

  const plannedTotal = records.reduce((total, record) => total + record.plannedHours, 0);
  const realizedTotal = records.reduce((total, record) => total + record.realizedHours, 0);
  const efficiency = plannedTotal ? Math.round(realizedTotal / plannedTotal * 100) : 0;

  const openCreate = () => {
    setEditingId(null);
    setInitialValues(createEmptyManpowerForm());
    setModalOpen(true);
  };

  const openEdit = (record: ManpowerRecord) => {
    setEditingId(record.id);
    setInitialValues({ weekNumber: record.weekNumber, year: record.year, trade: record.trade, plannedHours: record.plannedHours, realizedHours: record.realizedHours, employees: record.employees });
    setModalOpen(true);
  };

  const save = async (values: ManpowerInput) => {
    setSaving(true);
    try {
      const saved = editingId ? await manpowerService.update(editingId, values) : await manpowerService.create(id, values);
      setRecords(current => editingId ? current.map(record => record.id === saved.id ? saved : record) : [...current, saved]);
      setModalOpen(false);
    } finally { setSaving(false); }
  };

  const remove = async () => {
    if (!editingId || !window.confirm('Supprimer définitivement cette saisie MO ?')) return;
    setSaving(true);
    try {
      await manpowerService.remove(editingId);
      setRecords(current => current.filter(record => record.id !== editingId));
      setModalOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-375 flex-col gap-5 lg:flex-row lg:items-start">
        <SiteSectionNav siteId={id} />
        <div className="min-w-0 flex-1">
          <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <nav aria-label="Fil d’Ariane" className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                <Link to="/dashboard" className="hover:text-blue-700">Tous les chantiers</Link><span>/</span>
                <Link to={`/dashboard/${id}`} className="hover:text-blue-700">{siteName}</Link><span>/</span>
                <span className="font-semibold text-slate-800">Main-d’œuvre</span>
              </nav>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Main-d’œuvre — Planning vs Réel</h1>
              <p className="mt-1 text-xs text-slate-600">Suivez l’effectif et les heures réalisées pour le chantier {siteName}.</p>
            </div>
            <button type="button" onClick={openCreate} className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600"><span aria-hidden="true" className="mr-1">＋</span>Saisir MO</button>
          </header>

          {error && <section role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{error}</span><button type="button" onClick={refresh} className="font-semibold underline">Réessayer</button></section>}

          <section aria-label="Indicateurs main-d’œuvre" className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Effectif prévu" value={String(records.reduce((max, record) => Math.max(max, record.employees), 0))} detail="personnes" accent="text-slate-900" />
            <KpiCard label="Heures réalisées" value={`${realizedTotal.toLocaleString('fr-FR')} h`} detail="sur les saisies enregistrées" accent="text-slate-900" />
            <KpiCard label="Heures planifiées" value={`${plannedTotal.toLocaleString('fr-FR')} h`} detail="charge prévue" accent="text-slate-900" />
            <KpiCard label="Écart réalisé" value={`${efficiency}%`} detail={realizedTotal >= plannedTotal ? 'Dans ou au-dessus du planning' : 'Sous le planning'} accent={efficiency >= 100 ? 'text-emerald-700' : 'text-orange-700'} />
          </section>

          {loading ? <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">Chargement des données MO…</div> : <>
            <section className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Planning versus réalisé">
              <div className="mb-4"><h2 className="text-sm font-bold text-slate-900">Planning / Réalisé</h2><p className="mt-1 text-xs text-slate-500">Heures cumulées par métier.</p></div>
              {grouped.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">Aucune saisie MO pour le moment.</p> : <ResponsiveContainer width="100%" height={250}>
                <BarChart data={grouped} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 5 }}>
                  <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="label" width={100} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} h`, '']} />
                  <Bar dataKey="planned" name="Plannifié" fill="#cbd5e1" radius={[0, 5, 5, 0]} maxBarSize={18} />
                  <Bar dataKey="realized" name="Réalisé" fill="#6366f1" radius={[0, 5, 5, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>}
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold text-slate-900">Effectif par métier</h2><span className="text-xs text-slate-500">{records.length} saisie{records.length > 1 ? 's' : ''}</span></div>
              <div className="overflow-x-auto"><table className="w-full min-w-180 text-left text-xs"><thead className="bg-amber-50 text-slate-700"><tr><th className="px-4 py-3">Métier</th><th className="px-4 py-3">Semaine</th><th className="px-4 py-3">Effectif</th><th className="px-4 py-3">Plannifié</th><th className="px-4 py-3">Réalisé</th><th className="px-4 py-3">Écart</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{records.map(record => {
                  const gap = record.realizedHours - record.plannedHours;
                  return <tr key={record.id} className="hover:bg-slate-50"><td className="px-4 py-3 font-semibold text-slate-800"><button type="button" onClick={() => openEdit(record)} className="rounded text-left hover:text-blue-700 hover:underline">{WORKFORCE_TRADE_LABELS[record.trade]}</button></td><td className="px-4 py-3">S{record.weekNumber} · {record.year}</td><td className="px-4 py-3">{record.employees}</td><td className="px-4 py-3">{record.plannedHours} h</td><td className="px-4 py-3">{record.realizedHours} h</td><td className={`px-4 py-3 font-semibold ${gap >= 0 ? 'text-emerald-700' : 'text-orange-700'}`}>{gap >= 0 ? '+' : ''}{gap} h</td></tr>;
                })}{records.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500">Aucune saisie enregistrée.</td></tr>}</tbody></table></div>
            </section>
          </>}
        </div>
      </div>

      {modalOpen && <ManpowerModal siteName={siteName} initialValues={initialValues} isEditing={Boolean(editingId)} saving={saving} onClose={() => setModalOpen(false)} onSubmit={save} onDelete={editingId ? remove : undefined} />}
    </main>
  );
}
