import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    Injector,
    afterNextRender,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    signal,
} from '@angular/core';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithDateRangeLabels } from './date-range.model';
import { addDays, addMonths, compareDays, dateFormat, firstDayOfWeek, isOutside, makeDate, startOfDay } from './date-utils';

interface CalendarDay {
    date: Date;
    label: string;
    isStart: boolean;
    isEnd: boolean;
    isBetween: boolean;
    isToday: boolean;
    disabled: boolean;
}

let nextId = 0;

/**
 * One month of days showing a range, driven by mouse or keyboard (arrows, Home/End for the week,
 * Page Up/Down for the month, with Shift for the year). It only reports the day picked. Internal.
 */
@Component({
    selector: 'ngx-tilesmith-calendar',
    imports: [TilesmithIconComponent],
    templateUrl: './calendar.component.html',
    styleUrl: './calendar.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithCalendarComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);

    readonly start = input<Date | null>(null);
    readonly end = input<Date | null>(null);
    readonly min = input<Date | null>(null);
    readonly max = input<Date | null>(null);
    readonly locale = input.required<string>();
    readonly labels = input.required<Required<TilesmithDateRangeLabels>>();

    readonly picked = output<Date>();

    protected readonly titleId = `ngx-tilesmith-calendar-${nextId++}`;

    /** The day that holds the focus; its month is the one shown. */
    readonly active = linkedSignal<Date>(() => this.clamp(startOfDay(this.start() ?? this.end() ?? new Date())));

    /** The day under the pointer, to preview the range before its end is picked. */
    protected readonly hovered = signal<Date | null>(null);

    protected readonly title = computed(() =>
        dateFormat(this.locale(), { month: 'long', year: 'numeric' }).format(this.active()),
    );

    protected readonly weekdays = computed(() => {
        const first = firstDayOfWeek(this.locale());
        const short = dateFormat(this.locale(), { weekday: 'short' });
        const long = dateFormat(this.locale(), { weekday: 'long' });
        // 2 January 2000 was a Sunday.
        const days = Array.from({ length: 7 }, (_, index) => new Date(2000, 0, 2 + first + index));
        return days.map((day) => ({ short: short.format(day), long: long.format(day) }));
    });

    /** Weeks of the month, `null` standing for the days of its neighbours. */
    protected readonly weeks = computed<(CalendarDay | null)[][]>(() => {
        const year = this.active().getFullYear();
        const month = this.active().getMonth();
        const offset = (makeDate(year, month, 1).getDay() - firstDayOfWeek(this.locale()) + 7) % 7;
        const length = makeDate(year, month + 1, 0).getDate();
        const format = dateFormat(this.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        const start = this.start();
        const end = this.end() ?? this.previewEnd();
        const today = new Date();

        const days: (CalendarDay | null)[] = Array.from({ length: offset }, () => null);
        for (let day = 1; day <= length; day++) {
            const date = makeDate(year, month, day);
            const isStart = start !== null && compareDays(date, start) === 0;
            const isEnd = end !== null && compareDays(date, end) === 0;
            days.push({
                date,
                label: format.format(date),
                isStart,
                isEnd,
                isBetween: start !== null && end !== null && compareDays(date, start) > 0 && compareDays(date, end) < 0,
                isToday: compareDays(date, today) === 0,
                disabled: isOutside(date, this.min(), this.max()),
            });
        }
        while (days.length % 7 !== 0) days.push(null);
        return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
    });

    private readonly previewEnd = computed(() => {
        const start = this.start();
        const hovered = this.hovered();
        return start && hovered && compareDays(hovered, start) > 0 ? hovered : null;
    });

    protected isActive(date: Date): boolean {
        return compareDays(date, this.active()) === 0;
    }

    protected canGo(months: number): boolean {
        const month = addMonths(makeDate(this.active().getFullYear(), this.active().getMonth(), 1), months);
        const last = makeDate(month.getFullYear(), month.getMonth() + 1, 0);
        return months < 0 ? !isOutside(last, this.min(), null) : !isOutside(month, null, this.max());
    }

    protected go(months: number): void {
        this.active.set(this.clamp(addMonths(this.active(), months)));
    }

    protected pick(day: CalendarDay): void {
        if (day.disabled) return;
        this.active.set(day.date);
        this.picked.emit(day.date);
    }

    protected onKeydown(event: KeyboardEvent): void {
        const next = this.target(event);
        if (!next) return;
        event.preventDefault();
        this.active.set(this.clamp(next));
        this.hovered.set(this.active());
        afterNextRender(
            () => this.host.nativeElement.querySelector<HTMLElement>('.cal-day[tabindex="0"]')?.focus(),
            { injector: this.injector },
        );
    }

    private target({ key, shiftKey }: KeyboardEvent): Date | null {
        const active = this.active();
        const weekday = (active.getDay() - firstDayOfWeek(this.locale()) + 7) % 7;
        switch (key) {
            case 'ArrowLeft':
                return addDays(active, -1);
            case 'ArrowRight':
                return addDays(active, 1);
            case 'ArrowUp':
                return addDays(active, -7);
            case 'ArrowDown':
                return addDays(active, 7);
            case 'Home':
                return addDays(active, -weekday);
            case 'End':
                return addDays(active, 6 - weekday);
            case 'PageUp':
                return addMonths(active, shiftKey ? -12 : -1);
            case 'PageDown':
                return addMonths(active, shiftKey ? 12 : 1);
            default:
                return null;
        }
    }

    private clamp(date: Date): Date {
        const min = this.min();
        const max = this.max();
        if (min && compareDays(date, min) < 0) return startOfDay(min);
        if (max && compareDays(date, max) > 0) return startOfDay(max);
        return date;
    }
}
