import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TilesmithSelectLookupComponent } from 'ngx-tilesmith';

interface Contact {
    id: number;
    name: string;
    company: string;
}

interface Sector {
    code: string;
    label: string;
}

@Component({
    selector: 'app-select-lookup-demo',
    imports: [TilesmithSelectLookupComponent, ReactiveFormsModule],
    templateUrl: './select-lookup-demo.component.html',
    styleUrl: './select-lookup-demo.component.scss',
})
export class SelectLookupDemoComponent {
    // Long enough that scrolling to find an entry is the wrong answer — which is
    // what the search exists for.
    readonly contacts = signal<Contact[]>([
        { id: 1, name: 'Amaia Etxeberria', company: 'Nakamura Textiles' },
        { id: 2, name: 'Youssef Benali', company: 'Haddad Consulting' },
        { id: 3, name: 'Ingrid Solberg', company: 'Lindqvist Data AB' },
        { id: 4, name: 'Olivier Deschamps', company: 'Delacroix Studio' },
        { id: 5, name: 'Sofia Almeida', company: 'Ferreira & Costa' },
        { id: 6, name: 'Chidi Okafor', company: 'Okonkwo Logistics' },
        { id: 7, name: 'Mateo Reyes', company: 'Reyes Manufacturing' },
        { id: 8, name: 'Irina Petrova', company: 'Petrov Systems' },
        { id: 9, name: 'Grace Holloway', company: 'Acme' },
        { id: 10, name: 'Farida Haddad', company: 'Globex' },
        { id: 11, name: 'Kenji Mori', company: 'Initech' },
        { id: 12, name: 'Isabelle Laurent', company: 'Umbra Lighting' },
    ]);

    readonly sectors = signal<Sector[]>([
        { code: 'fin', label: 'Finance' },
        { code: 'hea', label: 'Health' },
        { code: 'tec', label: 'Technology' },
        { code: 'ret', label: 'Retail' },
        { code: 'ene', label: 'Energy' },
    ]);

    /** The lookup is a ControlValueAccessor, so it drives a form control. */
    readonly sectorControl = new FormControl<string | null>('tec');

    readonly selectedContact = signal<Contact | null>(null);
    readonly lastEvent = signal<string>('—');
    readonly isLoading = signal(false);
    readonly clearCount = signal(0);

    /** Shows how a function `displayKey` composes a label from several fields. */
    contactLabel = (contact: Contact): string => `${contact.name} — ${contact.company}`;

    onContactChange(value: unknown): void {
        this.lastEvent.set(`selectionChange — ${value ?? 'null'}`);
    }

    onContactItem(item: Contact | null): void {
        this.selectedContact.set(item);
    }

    toggleLoading(): void {
        this.isLoading.set(!this.isLoading());
    }

    toggleDisabled(): void {
        if (this.sectorControl.disabled) {
            this.sectorControl.enable();
        } else {
            this.sectorControl.disable();
        }
    }
}
