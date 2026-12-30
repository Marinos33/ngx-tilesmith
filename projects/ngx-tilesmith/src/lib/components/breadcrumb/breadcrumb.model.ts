/** One step of an `ngx-tilesmith-breadcrumb` trail. */
export interface TilesmithBreadcrumbItem {
    label: string;
    route?: string | string[];
    queryParams?: Record<string, string | number | boolean>;
    /** Runs on click, for a step that is not a page. Ignored when `route` is set. */
    action?: () => void;
    disabled?: boolean;
    /** The current page. */
    active?: boolean;
    clickable?: boolean;
}
