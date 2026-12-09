import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import SiteSectionNav from '../../Components/Dashboard/SiteSectionNav';
import KpiCard from '../../Components/Planning/PlanReception/KpiCard';
import ManpowerModal from '../../Components/Worksites/Manpower/ManpowerModal';
import { siteService } from '../../services/siteService';
import { manpowerService } from '../../services/manpowerService';
import {
  createEmptyManpowerDay,
  type ManpowerDay,
  type ManpowerDayInput,
} from './manpower.types';

const STANDARD_DAY_HOURS = 7.5;

interface WeekGroup {
  key: string;
  number: number;
  year: number;
  days: ManpowerDay[];
  actualHours: number;
  plannedHours: number;
}

interface ManpowerSummaryRow {
  key: string;
  label: string;
  planned: number;
  realized: number;
  employees: number;
}

function getIsoWeekInfo(dateValue: string) {
  const date = new Date(`${dateValue}T12:00:00`);
  date.setDate(date.getDate() + 4 - (date.getDay() || 7));
  const year = date.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { week, year };
}

function formatDate(value: string) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('fr-FR').format(new Date(`${value}T00:00:00`));
}

function getPlannedHeadcount(day: ManpowerDayInput) {
  return day.entries.reduce((sum, entry) => sum + (entry.planned ?? 0), 0);
}

function getGoHeadcount(day: ManpowerDayInput) {
  return day.entries.reduce((sum, entry) => sum + (entry.actual ?? 0), 0);
}

function getTotalHeadcount(day: ManpowerDayInput) {
  return getGoHeadcount(day);
}

function groupByWeek(days: ManpowerDay[]): WeekGroup[] {
  const groups = new Map<string, WeekGroup>();
  days.forEach(day => {
    const { week, year } = getIsoWeekInfo(day.date);
    const key = `${year}-W${String(week).padStart(2, '0')}`;
    const group = groups.get(key) ?? { key, number: week, year, days: [], actualHours: 0, plannedHours: 0 };
    group.days.push(day);
    group.actualHours += getTotalHeadcount(day) * STANDARD_DAY_HOURS;
    group.plannedHours += getPlannedHeadcount(day) * STANDARD_DAY_HOURS;
    groups.set(key, group);
  });
  return Array.from(groups.values()).map(group => ({
    ...group,
    days: group.days.sort((left, right) => left.date.localeCompare(right.date)),
  }));
}

function toDayInput(day: ManpowerDay): ManpowerDayInput {
  return {
    date: day.date,
    entries: day.entries.map(entry => ({ ...entry })),
  };
}

export default function Manpower() {
  const { id = '' } = useParams<{ id: string }>();
  const [siteName, setSiteName] = useState('Chargement du chantier…');
  const [records, setRecords] = useState<ManpowerDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<ManpowerDayInput>(() => createEmptyManpowerDay());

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
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le planning des effectifs.');
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  const weeks = useMemo(() => groupByWeek(records), [records]);
  const actualHours = records.reduce((sum, day) => sum + getTotalHeadcount(day) * STANDARD_DAY_HOURS, 0);
  const plannedHours = records.reduce((sum, day) => sum + getPlannedHeadcount(day) * STANDARD_DAY_HOURS, 0);
  const totalActualHeadcount = records.reduce((sum, day) => sum + getTotalHeadcount(day), 0);
  const totalPlannedHeadcount = records.reduce((sum, day) => sum + getPlannedHeadcount(day), 0);
  const maxPlannedHeadcount = records.reduce((max, day) => Math.max(max, getPlannedHeadcount(day)), 0);
  const efficiency = plannedHours > 0 ? Math.round(actualHours / plannedHours * 100) : 0;
  const summaryRows = useMemo<ManpowerSummaryRow[]>(() => {
    const totals = new Map<string, ManpowerSummaryRow>();
    records.forEach(day => {
      const dailyActual = new Map<string, number>();
      day.entries.forEach(entry => {
        const profession = entry.profession.trim();
        const provider = entry.provider.trim();
        const key = `${profession.toLocaleLowerCase()}::${provider.toLocaleLowerCase()}`;
        const label = [profession, provider].filter(Boolean).join(' · ') || 'Équipe sans catégorie';
        const row = totals.get(key) ?? { key, label, planned: 0, realized: 0, employees: 0 };
        row.planned += entry.planned ?? 0;
        row.realized += entry.actual ?? 0;
        dailyActual.set(key, (dailyActual.get(key) ?? 0) + (entry.actual ?? 0));
        totals.set(key, row);
      });
      dailyActual.forEach((value, key) => {
        const row = totals.get(key);
        if (row) row.employees = Math.max(row.employees, value);
      });
    });
    return Array.from(totals.values());
  }, [records]);
  const activeSummaryRows = summaryRows.filter(row => row.planned > 0 || row.realized > 0);
  const chartData = activeSummaryRows.map(row => ({
    label: row.label,
    planned: row.planned * STANDARD_DAY_HOURS,
    realized: row.realized * STANDARD_DAY_HOURS,
  }));

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try { await load(); } catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le planning des effectifs.'); } finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditingId(null);
    setInitialValues(createEmptyManpowerDay());
    setModalOpen(true);
  };

  const openEdit = (record: ManpowerDay) => {
    setEditingId(record.id);
    setInitialValues(toDayInput(record));
    setModalOpen(true);
  };

  const save = async (values: ManpowerDayInput) => {
    const duplicate = records.find(record => record.id !== editingId && record.date === values.date);
    if (duplicate) throw new Error('Une journée existe déjà à cette date. Modifiez la ligne existante.');

    setSaving(true);
    setError(null);
    try {
      const saved = editingId
        ? await manpowerService.update(editingId, values)
        : await manpowerService.create(id, values);
      setRecords(current => editingId
        ? current.map(record => record.id === saved.id ? saved : record).sort((left, right) => left.date.localeCompare(right.date))
        : [...current, saved].sort((left, right) => left.date.localeCompare(right.date)));
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editingId || !window.confirm('Supprimer définitivement cette journée d’effectif ?')) return;
    setSaving(true);
    try {
      await manpowerService.remove(editingId);
      setRecords(current => current.filter(record => record.id !== editingId));
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteDay = async (day: ManpowerDay) => {
    if (!window.confirm(`Supprimer la journée du ${formatDate(day.date)} ?`)) return;
    setSaving(true);
    setError(null);
    try {
      await manpowerService.remove(day.id);
      setRecords(current => current.filter(record => record.id !== day.id));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Impossible de supprimer cette journée.');
    } finally {
      setSaving(false);
    }
  };

  const numberCell = (value: number | null) => value === null ? '—' : value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1900px] flex-col gap-5 lg:flex-row lg:items-start">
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
              <p className="mt-1 text-xs text-slate-600">Effectifs prévus et réels par équipe, métier ou prestataire · {siteName}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-700"><Plus className="h-4 w-4" /> Saisir MO</button>
            </div>
          </header>

          {error && <section role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{error}</span><button type="button" onClick={refresh} className="font-semibold underline">Réessayer</button></section>}

          <section aria-label="Indicateurs main-d’œuvre" className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Effectif prévu" value={String(maxPlannedHeadcount)} detail="personnes au jour le plus chargé" accent="text-slate-900" />
            <KpiCard label="Heures réalisées" value={`${actualHours.toLocaleString('fr-FR')} h`} detail={`${totalActualHeadcount} présences enregistrées`} accent="text-slate-900" />
            <KpiCard label="Heures planifiées" value={`${plannedHours.toLocaleString('fr-FR')} h`} detail={`${totalPlannedHeadcount} présences planifiées`} accent="text-slate-900" />
            <KpiCard label="Écart réalisé" value={`${efficiency}%`} detail={actualHours >= plannedHours ? 'Dans ou au-dessus du planning' : 'Sous le planning'} accent={efficiency >= 100 ? 'text-emerald-700' : 'text-orange-700'} />
          </section>

          <section className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold text-slate-900">Effectif par métier</h2><span className="text-xs text-slate-500">{records.length} journée{records.length !== 1 ? 's' : ''}</span></div>
            <div className="overflow-x-auto"><table className="w-full min-w-180 text-left text-xs"><thead className="bg-slate-100 text-slate-700"><tr><th className="px-4 py-3">Métier / équipe</th><th className="px-4 py-3">Effectif max / jour</th><th className="px-4 py-3">Heures planifiées</th><th className="px-4 py-3">Heures réalisées</th><th className="px-4 py-3">Écart</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{activeSummaryRows.map(row => {
                const rowPlannedHours = row.planned * STANDARD_DAY_HOURS;
                const rowActualHours = row.realized * STANDARD_DAY_HOURS;
                const gap = rowActualHours - rowPlannedHours;
                return <tr key={row.key} className="hover:bg-slate-50"><td className="px-4 py-3 font-semibold text-slate-800">{row.label}</td><td className="px-4 py-3">{numberCell(row.employees)}</td><td className="px-4 py-3">{rowPlannedHours.toLocaleString('fr-FR')} h</td><td className="px-4 py-3">{rowActualHours.toLocaleString('fr-FR')} h</td><td className="px-4 py-3 font-semibold text-slate-700">{gap >= 0 ? '+' : ''}{gap.toLocaleString('fr-FR')} h</td></tr>;
              })}{activeSummaryRows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Aucune saisie MO pour le moment.</td></tr>}</tbody>
            </table></div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div><h2 className="text-sm font-bold text-slate-900">Planning quotidien des équipes</h2><p className="mt-0.5 text-xs text-slate-500">Date, métier et prestataire facultatifs, effectifs prévus/réels et totaux hebdomadaires · 7,5 h par personne.</p></div>
            </div>

            {loading ? <div className="py-16 text-center text-sm text-slate-500">Chargement du planning MO…</div> : <div className="max-h-[72vh] overflow-auto">
              <table className="w-full min-w-262.5 border-separate border-spacing-0 text-left text-xs">
                <thead className="sticky top-0 z-30 text-center font-bold text-slate-900">
                  <tr className="bg-slate-100">
                    <th className="sticky left-0 z-40 border border-slate-300 px-3 py-3">Semaine</th>
                    <th className="sticky left-16 z-40 border border-slate-300 px-3 py-3">Date</th>
                    <th className="min-w-64 border border-slate-300 px-3 py-3">Métier / prestataire</th>
                    <th className="border border-slate-300 px-3 py-3">Prévu</th>
                    <th className="border border-slate-300 px-3 py-3">Réel</th>
                    <th className="border border-slate-300 px-3 py-3">Heures du jour</th>
                    <th className="border border-slate-300 px-3 py-3">Réel semaine</th>
                    <th className="border border-slate-300 px-3 py-3">Prévu semaine</th>
                    <th className="border border-slate-300 px-3 py-3">Écart semaine</th>
                    <th className="border border-slate-300 px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {weeks.map(week => week.days.map((day, index) => {
                    const planned = getPlannedHeadcount(day);
                    const actual = getTotalHeadcount(day);
                    const details = day.entries.filter(entry => entry.profession.trim() || entry.provider.trim() || entry.planned !== null || entry.actual !== null);
                    return <tr key={day.id} className="bg-white hover:bg-slate-50">
                      {index === 0 && <td rowSpan={week.days.length} className="sticky left-0 z-20 border-x border-b border-slate-300 bg-slate-100 px-3 py-2 text-center align-middle font-bold">S{week.number}</td>}
                      <td className="sticky left-16 z-20 whitespace-nowrap border-x border-b border-slate-300 bg-white px-3 py-2 text-center font-medium">{formatDate(day.date)}</td>
                      <td className="border-x border-b border-slate-200 px-3 py-2">
                        {details.length ? <ul className="space-y-1">{details.map(entry => <li key={entry.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-slate-800">{[entry.profession, entry.provider].filter(Boolean).join(' · ') || 'Équipe sans catégorie'}</span>
                          <span className="text-slate-500">Prévu {numberCell(entry.planned)} · Réel {numberCell(entry.actual)}</span>
                        </li>)}</ul> : <span className="text-slate-400">Aucun détail</span>}
                      </td>
                      <td className="border-x border-b border-slate-200 bg-white px-3 py-2 text-center">{planned}</td>
                      <td className="border-x border-b border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold">{actual}</td>
                      <td className="border-x border-b border-slate-200 bg-slate-50 px-3 py-2 text-center">{(actual * STANDARD_DAY_HOURS).toLocaleString('fr-FR')} h</td>
                      {index === 0 && <>
                        <td rowSpan={week.days.length} className="border-x border-b border-slate-300 bg-slate-100 px-3 py-2 text-center align-middle font-bold">{week.actualHours.toLocaleString('fr-FR')} h</td>
                        <td rowSpan={week.days.length} className="border-x border-b border-slate-300 bg-slate-100 px-3 py-2 text-center align-middle font-bold">{week.plannedHours.toLocaleString('fr-FR')} h</td>
                        <td rowSpan={week.days.length} className="border-x border-b border-slate-300 bg-slate-100 px-3 py-2 text-center align-middle font-bold text-slate-700">{week.actualHours - week.plannedHours >= 0 ? '+' : ''}{(week.actualHours - week.plannedHours).toLocaleString('fr-FR')} h</td>
                      </>}
                      <td className="border-x border-b border-slate-200 px-2 py-1 text-center"><div className="flex justify-center gap-1">
                        <button type="button" aria-label={`Modifier le ${formatDate(day.date)}`} title="Modifier" onClick={() => openEdit(day)} className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label={`Supprimer le ${formatDate(day.date)}`} title="Supprimer" disabled={saving} onClick={() => void deleteDay(day)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div></td>
                    </tr>;
                  }))}
                  {records.length === 0 && <tr><td colSpan={10} className="px-6 py-16 text-center">
                    <p className="text-sm font-semibold text-slate-700">Aucune journée d’effectif enregistrée</p>
                    <p className="mt-1 text-xs text-slate-500">Ajoutez une date et renseignez uniquement les métiers ou prestataires utiles.</p>
                    <button type="button" onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"><Plus className="h-4 w-4" /> Ajouter une journée</button>
                  </td></tr>}
                </tbody>
              </table>
            </div>}
          </section>

          <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Graphique planning versus réalisé par équipe">
            <div className="mb-4"><h2 className="text-sm font-bold text-slate-900">Planning / Réalisé</h2><p className="mt-1 text-xs text-slate-500">Heures cumulées par métier et prestataire.</p></div>
            {loading ? <div className="py-10 text-center text-sm text-slate-500">Chargement…</div> : chartData.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">Aucune donnée d’effectif pour le moment.</p> : <ResponsiveContainer width="100%" height={Math.max(280, chartData.length * 38)}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 5 }}>
                <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} label={{ value: 'Heures', position: 'insideBottom', offset: -4 }} />
                <YAxis type="category" dataKey="label" width={135} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={label => `Équipe : ${String(label)}`}
                  formatter={(value, name) => [`${value} h`, name]}
                />
                <Legend verticalAlign="bottom" height={32} />
                <Bar dataKey="planned" name="Planning" fill="#cbd5e1" radius={[0, 5, 5, 0]} maxBarSize={18} />
                <Bar dataKey="realized" name="Réalisé" fill="#6366f1" radius={[0, 5, 5, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>}
          </section>
        </div>
      </div>

      {modalOpen && <ManpowerModal
        key={editingId ?? 'new-manpower-day'}
        siteName={siteName}
        initialValues={initialValues}
        isEditing={Boolean(editingId)}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={save}
        onDelete={editingId ? remove : undefined}
      />}
    </main>
  );
}
