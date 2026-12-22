import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PageResponse } from '../api/http';

/** Previous / Next under a paged list; hidden when everything fits on one page. */
export default function Pager({ data, onPage, disabled }: { data: PageResponse<unknown> | null; onPage: (page: number) => void; disabled?: boolean }) {
  if (!data || data.totalPages <= 1) {
    return null;
  }
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <Button variant="outline" type="button" disabled={disabled || data.page <= 0} onClick={() => onPage(data.page - 1)}>
        <ChevronLeft data-icon="inline-start" aria-hidden="true" />
        Previous
      </Button>
      <span className="text-sm text-muted-foreground" aria-live="polite">
        Page {data.page + 1} of {data.totalPages}
      </span>
      <Button variant="outline" type="button" disabled={disabled || data.page >= data.totalPages - 1} onClick={() => onPage(data.page + 1)}>
        Next
        <ChevronRight data-icon="inline-end" aria-hidden="true" />
      </Button>
    </nav>
  );
}
