import { Observable } from 'rxjs';
import { DEFAULT_GRID_LABELS, TilesmithGridLabels } from '../grid/grid.model';

/** What `details` may return: the rows themselves, or a request for them. */
export type TilesmithDetailRows<D> = readonly D[] | Observable<readonly D[]> | Promise<readonly D[]>;

/** Texts of both grids, and those of an opened row. */
export interface TilesmithMasterDetailLabels extends TilesmithGridLabels {
    /** Shown in an opened row that has no detail rows */
    detailsEmptyText?: string;
    /** Shown when the detail rows could not be loaded */
    detailsErrorText?: string;
    /** Button that loads them again */
    detailsRetryLabel?: string;
}

export const DEFAULT_MASTER_DETAIL_LABELS: Required<TilesmithMasterDetailLabels> = {
    ...DEFAULT_GRID_LABELS,
    detailsEmptyText: 'No details',
    detailsErrorText: 'The details could not be loaded',
    detailsRetryLabel: 'Try again',
};
