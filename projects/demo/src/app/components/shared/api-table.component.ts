import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface ApiRow {
  name: string;
  /** Left out for a CSS variable, which only has a default. */
  type?: string;
  default?: string;
  description: string;
}

/** An API reference table: `<app-api-table heading="Inputs" [rows]="inputs" />`. */
@Component({
  selector: 'app-api-table',
  template: `
    <h3>{{ heading() }}</h3>
    <div class="api-table-scroll">
      <table class="api-table">
        <thead>
          <tr>
            <th>Name</th>
            @if (hasTypes()) {
              <th>Type</th>
            }
            @if (hasDefaults()) {
              <th>Default</th>
            }
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.name) {
            <tr>
              <td><code>{{ row.name }}</code></td>
              @if (hasTypes()) {
                <td><code>{{ row.type }}</code></td>
              }
              @if (hasDefaults()) {
                <td>
                  @if (row.default) {
                    <code>{{ row.default }}</code>
                  } @else {
                    —
                  }
                </td>
              }
              <td>{{ row.description }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiTableComponent {
  readonly heading = input.required<string>();
  readonly rows = input.required<ApiRow[]>();

  protected readonly hasTypes = computed(() => this.rows().some((row) => row.type));
  protected readonly hasDefaults = computed(() => this.rows().some((row) => row.default));
}
