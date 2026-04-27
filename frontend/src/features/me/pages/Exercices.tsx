"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Pagination } from "@/src/components/ui/pagination";
import { Input, Select } from "@/src/components/ui/forms";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { useExerciceFilters } from "@/src/features/exercices/hooks";
import { useDebouncedValue } from "@/src/hooks/use-debounced-value";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import type { Exercice } from "@/src/types/domain";
import { Page } from "./_shared";

export function ExercicesPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [bodyPart, setBodyPart] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipement, setEquipement] = useState("");
  const filters = useExerciceFilters();

  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (bodyPart) params.body_part_principale = bodyPart;
    if (muscle) params.muscle_cible_principal = muscle;
    if (equipement) params.equipement_principal = equipement;
    return params;
  }, [debouncedSearch, bodyPart, muscle, equipement]);

  const query = usePagedApi<Exercice>("/api/exercices", queryParams);
  useEffect(() => {
    query.setPage(1);
  }, [debouncedSearch, bodyPart, muscle, equipement]);

  const rows = query.data?.data || [];

  return (
    <Page title="Catalogue d'exercices" eyebrow="Bibliotheque">
      <div className="filter-bar">
        <Input
          placeholder="Rechercher un exercice..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select value={bodyPart} onChange={(event) => setBodyPart(event.target.value)}>
          <option value="">Body part</option>
          {(filters.data?.body_parts || []).map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </Select>
        <Select value={muscle} onChange={(event) => setMuscle(event.target.value)}>
          <option value="">Muscle cible</option>
          {(filters.data?.target_muscles || []).map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </Select>
        <Select value={equipement} onChange={(event) => setEquipement(event.target.value)}>
          <option value="">Equipement</option>
          {(filters.data?.equipements || []).map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </Select>
      </div>

      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? <ErrorState message={query.error.message} onRetry={() => query.refetch()} /> : null}

      {!query.isLoading && !query.isError ? (
        <>
          <div className="exercise-grid">
            {rows.map((exercice) => (
              <Link
                key={exercice.exercice_id}
                href={`/me/exercices/${exercice.exercice_id}`}
                className="exercise-card"
              >
                {exercice.gif_180_url || exercice.gif_180_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={exercice.gif_180_url || exercice.gif_180_path || ""} alt={exercice.nom} loading="lazy" />
                ) : (
                  <div className="exercise-thumb-fallback"><Search size={20} /></div>
                )}
                <div>
                  <strong>{exercice.nom}</strong>
                  <small className="muted">
                    {[
                      exercice.body_part_principale,
                      exercice.muscle_cible_principal,
                      exercice.equipement_principal
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </small>
                </div>
              </Link>
            ))}
            {rows.length === 0 ? <div className="muted">Aucun exercice trouve.</div> : null}
          </div>
          <Pagination meta={query.data?.meta} page={query.page} onPageChange={query.setPage} />
        </>
      ) : null}
    </Page>
  );
}
