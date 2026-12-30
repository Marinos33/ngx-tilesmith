import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChildren, input, model } from '@angular/core';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithTabComponent } from './tab.component';

/**
 * Panels of one page, shown one at a time, each declared as an `<ngx-tilesmith-tab>`. The arrow keys, Home and
 * End move between them. For separate pages with their own address, use links. Built on Angular Aria.
 */
@Component({
    selector: 'ngx-tilesmith-tabs',
    imports: [NgTemplateOutlet, Tab, TabContent, TabList, TabPanel, Tabs, TilesmithIconComponent],
    templateUrl: './tabs.component.html',
    styleUrl: './tabs.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithTabsComponent {
    /** Accessible name of the row of tabs. */
    readonly label = input.required<string>();
    /** `value` of the open tab. The first one that is not disabled when empty or unknown. */
    readonly selected = model<string>('');

    private readonly children = contentChildren(TilesmithTabComponent);

    protected readonly tabs = computed(() => this.children().map((tab, index) => ({ tab, value: tab.value() || String(index) })));

    protected readonly current = computed(() => {
        const known = this.tabs().find(({ value }) => value === this.selected());
        return (known ?? this.tabs().find(({ tab }) => !tab.disabled()))?.value;
    });

    protected onSelect(value: string | undefined): void {
        // Also called when the row of tabs settles on `current` by itself, which is not a choice.
        if (value !== undefined && value !== this.current()) this.selected.set(value);
    }
}
