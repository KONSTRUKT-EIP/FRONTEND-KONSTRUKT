import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Plus } from 'lucide-react';
import SiteSectionNav from '../../Components/Dashboard/SiteSectionNav';
import CatalogEntryModal from '../../Components/Worksites/GrossWorkProgress/CatalogEntryModal';
import ProgressEntryModal from '../../Components/Worksites/GrossWorkProgress/ProgressEntryModal';
import ProgressSummary from '../../Components/Worksites/GrossWorkProgress/ProgressSummary';
import WorkItemDetailModal from '../../Components/Worksites/GrossWorkProgress/WorkItemDetailModal';
import WorkProgressTable from '../../Components/Worksites/GrossWorkProgress/WorkProgressTable';
import { siteService } from '../../services/siteService';
import { grossWorkCatalogService, type ProgressCategoryInput } from '../../services/grossWorkCatalogService';
import { grossWorkProgressService } from '../../services/grossWorkProgressService';
import type {
  ProgressCategory,
  ProgressRecord,
  ProgressRecordInput,
  ProgressWorkItem,
  ProgressWorkItemInput,
} from './grossWorkProgress.types';

type CatalogModalState = {
  mode: 'CATEGORY' | 'WORK_ITEM';
  category?: ProgressCategory | null;
  workItem?: ProgressWorkItem | null;
  initialCategoryId?: string;
} | null;

function formatNumber(value: number) {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

function getWorkItemActual(itemId: string, records: ProgressRecord[]) {
  return records.filter(record => record.workItemId === itemId)
    .reduce((sum, record) => sum + (record.actual ?? 0), 0);
}

export default function GrossWorkProgressPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [siteName, setSiteName] = useState('Chargement du chantier…');
  const [categories, setCategories] = useState<ProgressCategory[]>([]);
  const [workItems, setWorkItems] = useState<ProgressWorkItem[]>([]);
  const [records, setRecords] = useState<ProgressRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogSaving, setCatalogSaving] = useState(false);
  const [busyRecordId, setBusyRecordId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [entryRecord, setEntryRecord] = useState<ProgressRecord | null>(null);
  const [entryInitialWorkItemId, setEntryInitialWorkItemId] = useState<string | undefined>();
  const [entryOpen, setEntryOpen] = useState(false);
  const [catalogModal, setCatalogModal] = useState<CatalogModalState>(null);

  const refreshPageData = async () => {
    const [catalog, progressRecords] = await Promise.all([
      grossWorkCatalogService.list(id),
      grossWorkProgressService.list(id),
    ]);
    setCategories(catalog.categories);
    setWorkItems(catalog.workItems);
    setRecords(progressRecords);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      siteService.getSite(id),
      grossWorkCatalogService.list(id),
      grossWorkProgressService.list(id),
    ])
      .then(([site, catalog, progressRecords]) => {
        if (!active) return;
        setSiteName(site.name);
        setCategories(catalog.categories);
        setWorkItems(catalog.workItems);
        setRecords(progressRecords);
        setError(null);
      })
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le planning gros œuvre.');
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  const selectedItem = useMemo(
    () => workItems.find(item => item.id === selectedItemId) ?? null,
    [selectedItemId, workItems],
  );
  const totalRecords = records.length;

  const openNewEntry = (workItemId?: string) => {
    if (workItems.length === 0) {
      setError('Ajoutez d’abord une catégorie puis un ouvrage avant de saisir le réel.');
      return;
    }
    setEntryRecord(null);
    setEntryInitialWorkItemId(workItemId);
    setModalError(null);
    setEntryOpen(true);
  };

  const openEditEntry = (record: ProgressRecord) => {
    setEntryRecord(record);
    setEntryInitialWorkItemId(record.workItemId);
    setModalError(null);
    setEntryOpen(true);
  };

  const openNewCategory = () => {
    setModalError(null);
    setCatalogModal({ mode: 'CATEGORY' });
  };

  const openNewWorkItem = (categoryId?: string) => {
    if (categories.length === 0) {
      setError('Créez d’abord une catégorie, par exemple « Fondation ».');
      return;
    }
    setModalError(null);
    setCatalogModal({ mode: 'WORK_ITEM', initialCategoryId: categoryId });
  };

  const handleSaveEntry = async (value: ProgressRecordInput) => {
    const duplicate = records.find(record => record.id !== entryRecord?.id && record.workItemId === value.workItemId && record.date === value.date);
    if (duplicate) {
      setModalError('Une saisie existe déjà pour cet ouvrage à cette date. Modifiez la ligne existante.');
      return;
    }

    setSaving(true);
    setModalError(null);
    setError(null);
    try {
      const saved = entryRecord
        ? await grossWorkProgressService.update(entryRecord.id, value)
        : await grossWorkProgressService.create(id, value);
      setRecords(current => entryRecord
        ? current.map(record => record.id === saved.id ? saved : record).sort((left, right) => left.date.localeCompare(right.date))
        : [...current, saved].sort((left, right) => left.date.localeCompare(right.date)));
      setEntryOpen(false);
    } catch (saveError) {
      setModalError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer cette saisie.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (value: ProgressCategoryInput) => {
    const duplicate = categories.some(category => category.id !== catalogModal?.category?.id && category.name.trim().toLocaleLowerCase('fr') === value.name.trim().toLocaleLowerCase('fr'));
    if (duplicate) {
      setModalError('Une catégorie portant ce nom existe déjà.');
      return;
    }
    setCatalogSaving(true);
    setModalError(null);
    try {
      const saved = catalogModal?.category
        ? await grossWorkCatalogService.updateCategory(catalogModal.category.id, value)
        : await grossWorkCatalogService.createCategory(id, value);
      setCategories(current => [...current.filter(category => category.id !== saved.id), saved].sort((left, right) => left.name.localeCompare(right.name, 'fr')));
      setCatalogModal(null);
    } catch (saveError) {
      setModalError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer la catégorie.');
    } finally {
      setCatalogSaving(false);
    }
  };

  const handleSaveWorkItem = async (value: ProgressWorkItemInput) => {
    const duplicate = workItems.some(item => item.id !== catalogModal?.workItem?.id && item.categoryId === value.categoryId && item.name.trim().toLocaleLowerCase('fr') === value.name.trim().toLocaleLowerCase('fr'));
    if (duplicate) {
      setModalError('Un ouvrage portant ce nom existe déjà dans cette catégorie.');
      return;
    }
    setCatalogSaving(true);
    setModalError(null);
    try {
      const saved = catalogModal?.workItem
        ? await grossWorkCatalogService.updateWorkItem(catalogModal.workItem.id, value)
        : await grossWorkCatalogService.createWorkItem(id, value);
      setWorkItems(current => [...current.filter(item => item.id !== saved.id), saved].sort((left, right) => left.name.localeCompare(right.name, 'fr')));
      setCatalogModal(null);
    } catch (saveError) {
      setModalError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer l’ouvrage.');
    } finally {
      setCatalogSaving(false);
    }
  };

  const handleDeleteCategory = async (category: ProgressCategory) => {
    const items = workItems.filter(item => item.categoryId === category.id);
    if (items.length > 0) {
      setError(`Supprimez ou déplacez d’abord les ${items.length} ouvrage(s) de « ${category.name} ».`);
      return;
    }
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ?`)) return;
    setCatalogSaving(true);
    setError(null);
    try {
      await grossWorkCatalogService.deleteCategory(category.id);
      setCategories(current => current.filter(item => item.id !== category.id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Impossible de supprimer cette catégorie.');
    } finally {
      setCatalogSaving(false);
    }
  };

  const handleDeleteWorkItem = async (workItem: ProgressWorkItem) => {
    const itemRecords = records.filter(record => record.workItemId === workItem.id);
    const warning = itemRecords.length > 0
      ? `Supprimer « ${workItem.name} » et ses ${itemRecords.length} saisie(s) d’avancement ?`
      : `Supprimer l’ouvrage « ${workItem.name} » ?`;
    if (!window.confirm(warning)) return;
    setCatalogSaving(true);
    setError(null);
    try {
      await Promise.all(itemRecords.map(record => grossWorkProgressService.delete(record.id)));
      await grossWorkCatalogService.deleteWorkItem(workItem.id);
      setRecords(current => current.filter(record => record.workItemId !== workItem.id));
      setWorkItems(current => current.filter(item => item.id !== workItem.id));
      if (selectedItemId === workItem.id) setSelectedItemId(null);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Impossible de supprimer cet ouvrage.');
      try { await refreshPageData(); } catch { /* Keep the original API error visible. */ }
    } finally {
      setCatalogSaving(false);
    }
  };

  const handleDeleteEntry = async (record: ProgressRecord) => {
    if (!window.confirm('Supprimer définitivement cette saisie ?')) return;
    setBusyRecordId(record.id);
    setError(null);
    try {
      await grossWorkProgressService.delete(record.id);
      setRecords(current => current.filter(item => item.id !== record.id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Impossible de supprimer cette saisie.');
    } finally {
      setBusyRecordId(null);
    }
  };

  const exportCsv = () => {
    const rows = records.map(record => {
      const item = workItems.find(workItem => workItem.id === record.workItemId);
      const category = categories.find(value => value.id === item?.categoryId);
      return [category?.name ?? '', item?.name ?? '', record.date, item?.unit ?? '', record.planned, record.actual ?? '', record.actual === null ? '' : record.actual - record.planned, record.comment];
    });
    const csv = [['Catégorie', 'Ouvrage', 'Date', 'Unité', 'Planning', 'Réel', 'Écart', 'Commentaire'], ...rows]
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `planning-gros-oeuvre-${id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-375 flex-col gap-5 lg:flex-row lg:items-start">
        <SiteSectionNav siteId={id} />
        <div className="min-w-0 flex-1">
          <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <nav aria-label="Fil d’Ariane" className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                <Link to="/dashboard" className="hover:text-blue-700">Tous les chantiers</Link>
                <span>/</span><Link to={`/dashboard/${id}`} className="hover:text-blue-700">{siteName}</Link><span>/</span>
                <span className="font-semibold text-slate-800">Planning</span>
              </nav>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Planning — Avancement du gros œuvre</h1>
              <p className="mt-1 text-xs text-slate-600">Créez vos catégories d’ouvrages et suivez leur avancement par date.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={exportCsv} disabled={records.length === 0} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"><Download className="h-4 w-4" /> Exporter Excel</button>
              <button type="button" onClick={openNewCategory} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"><Plus className="h-4 w-4" /> Ajouter une catégorie</button>
              <button type="button" onClick={() => openNewWorkItem()} disabled={categories.length === 0} className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" /> Ajouter un ouvrage</button>
              <button type="button" onClick={() => openNewEntry()} disabled={workItems.length === 0} className="flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" /> Saisir le réel</button>
            </div>
          </header>

          {error && <section role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{error}</span><button type="button" onClick={() => void refreshPageData().then(() => setError(null)).catch(refreshError => setError(refreshError instanceof Error ? refreshError.message : 'Impossible de recharger les données.'))} className="font-semibold underline">Réessayer</button></section>}

          <ProgressSummary categories={categories} workItems={workItems} records={records} />

          <section aria-label="Synthèse par catégorie" className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {categories.map(category => {
              const items = workItems.filter(item => item.categoryId === category.id);
              const mainItem = items.find(item => records.some(record => record.workItemId === item.id && record.actual !== null)) ?? items[0];
              const actual = mainItem ? getWorkItemActual(mainItem.id, records) : 0;
              const progress = mainItem && mainItem.plannedTotal > 0 ? Math.min(100, Math.round(actual / mainItem.plannedTotal * 100)) : 0;
              return <article key={category.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3"><h2 className="truncate text-xs font-bold text-slate-800">{category.name}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${progress ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>{progress ? 'En cours' : 'À venir'}</span></div>
                {mainItem ? <><p className="mt-1 truncate text-[11px] text-slate-500">{mainItem.name}: {formatNumber(actual)} / {mainItem.plannedTotal.toLocaleString('fr-FR')} {mainItem.unit}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-violet-600" style={{ width: `${progress}%` }} /></div><p className="mt-1 text-[10px] text-slate-500">{progress} % réalisé · {items.length} ouvrage{items.length > 1 ? 's' : ''}</p></> : <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500"><span>Aucun ouvrage dans cette catégorie</span><button type="button" onClick={() => openNewWorkItem(category.id)} className="font-semibold text-orange-700 hover:underline">Ajouter</button></div>}
              </article>;
            })}
          </section>

          {loading ? <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">Chargement du planning…</div> : <WorkProgressTable
            categories={categories}
            workItems={workItems}
            records={records}
            onSelect={item => setSelectedItemId(item.id)}
            onAddCategory={openNewCategory}
            onEditCategory={category => { setModalError(null); setCatalogModal({ mode: 'CATEGORY', category }); }}
            onDeleteCategory={category => void handleDeleteCategory(category)}
            onAddWorkItem={openNewWorkItem}
            onEditWorkItem={item => { setModalError(null); setCatalogModal({ mode: 'WORK_ITEM', workItem: item }); }}
            onDeleteWorkItem={item => void handleDeleteWorkItem(item)}
          />}
          <p className="mt-3 text-right text-xs text-slate-500">{totalRecords} saisie{totalRecords > 1 ? 's' : ''} · {categories.length} catégorie{categories.length > 1 ? 's' : ''} · {workItems.length} ouvrage{workItems.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      {selectedItem && <WorkItemDetailModal
        item={selectedItem}
        categoryName={categories.find(category => category.id === selectedItem.categoryId)?.name ?? 'Catégorie supprimée'}
        records={records}
        busyRecordId={busyRecordId}
        onClose={() => setSelectedItemId(null)}
        onAddRecord={openNewEntry}
        onEditRecord={openEditEntry}
        onDeleteRecord={record => void handleDeleteEntry(record)}
      />}

      {entryOpen && <ProgressEntryModal
        key={entryRecord?.id ?? `new-${entryInitialWorkItemId ?? 'all'}`}
        categories={categories}
        workItems={workItems}
        initialWorkItemId={entryInitialWorkItemId}
        record={entryRecord}
        saving={saving}
        error={modalError}
        onClose={() => setEntryOpen(false)}
        onSave={value => void handleSaveEntry(value)}
      />}

      {catalogModal && <CatalogEntryModal
        key={`${catalogModal.mode}-${catalogModal.category?.id ?? catalogModal.workItem?.id ?? catalogModal.initialCategoryId ?? 'new'}`}
        mode={catalogModal.mode}
        categories={categories}
        category={catalogModal.category}
        workItem={catalogModal.workItem}
        initialCategoryId={catalogModal.initialCategoryId}
        saving={catalogSaving}
        error={modalError}
        onClose={() => setCatalogModal(null)}
        onSaveCategory={value => void handleSaveCategory(value)}
        onSaveWorkItem={value => void handleSaveWorkItem(value)}
      />}
    </main>
  );
}
