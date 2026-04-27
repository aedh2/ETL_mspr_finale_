"use client";

import { useMemo } from "react";
import { Camera } from "lucide-react";
import { ChartCard } from "@/src/components/ui/cards";
import { Pagination } from "@/src/components/ui/pagination";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { formatDate } from "@/src/lib/format";
import type { ProgressionPhoto } from "@/src/types/domain";
import { Page } from "./_shared";

export function PhotosPage() {
  const query = usePagedApi<ProgressionPhoto>("/api/me/photos");
  const photos = query.data?.data || [];

  const beforeAfter = useMemo(() => {
    const sorted = [...photos].sort((a, b) =>
      String(a.prise_le || "").localeCompare(String(b.prise_le || ""))
    );
    return { before: sorted[0], after: sorted[sorted.length - 1] };
  }, [photos]);

  return (
    <Page title="Photos de progression" eyebrow="Suivi visuel">
      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? <ErrorState message={query.error.message} onRetry={() => query.refetch()} /> : null}
      {!query.isLoading && !query.isError ? (
        <>
          {beforeAfter.before && beforeAfter.after && beforeAfter.before.photo_id !== beforeAfter.after.photo_id ? (
            <ChartCard title="Avant / Apres">
              <div className="before-after">
                <PhotoCard photo={beforeAfter.before} caption="Avant" />
                <PhotoCard photo={beforeAfter.after} caption="Apres" />
              </div>
            </ChartCard>
          ) : null}

          <ChartCard title="Chronologie">
            {photos.length === 0 ? (
              <div className="muted">Aucune photo enregistree.</div>
            ) : (
              <div className="gallery-grid">
                {photos.map((photo) => (
                  <figure key={photo.photo_id}>
                    {photo.image_url || photo.url || photo.image_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo.image_url || photo.url || photo.image_path || ""} alt={photo.commentaire || `Photo ${photo.photo_id}`} loading="lazy" />
                    ) : (
                      <div className="exercise-thumb-fallback"><Camera size={20} /></div>
                    )}
                    <figcaption>
                      <strong>{photo.type_photo || "Photo"}</strong>
                      <span>{formatDate(photo.prise_le)}</span>
                      {photo.commentaire ? <span style={{ display: "block", marginTop: 4 }}>{photo.commentaire}</span> : null}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </ChartCard>
          <Pagination meta={query.data?.meta} page={query.page} onPageChange={query.setPage} />
        </>
      ) : null}
    </Page>
  );
}

function PhotoCard({ photo, caption }: { photo: ProgressionPhoto; caption: string }) {
  return (
    <figure className="before-after-card">
      {photo.image_url || photo.url || photo.image_path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.image_url || photo.url || photo.image_path || ""} alt={`${caption} - ${photo.commentaire || ""}`} loading="lazy" />
      ) : (
        <div className="exercise-thumb-fallback"><Camera size={24} /></div>
      )}
      <figcaption>
        <strong>{caption}</strong>
        <span className="muted">{formatDate(photo.prise_le)}</span>
      </figcaption>
    </figure>
  );
}
