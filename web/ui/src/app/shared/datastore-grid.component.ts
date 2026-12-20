import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { BytesPipe, Datastore, HostScoped } from '../core';
import { ObjectIconComponent } from './object-icon.component';

interface DatastoreRow {
  hostId: string;
  host: string;
  name: string;
  status: string;
  type: string;
  capacity: number;
  free: number;
}

@Component({
  selector: 'app-datastore-grid',
  imports: [ClarityModule, RouterLink, ObjectIconComponent, BytesPipe],
  template: `
    <clr-datagrid class="datagrid-compact">
      <clr-dg-column [clrDgField]="'name'" [clrDgSortOrder]="1"><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></clr-dg-column>
      <clr-dg-column [clrDgField]="'status'"><ng-container i18n="@@ui_920e413c7d41">Status</ng-container></clr-dg-column>
      <clr-dg-column [clrDgField]="'type'"><ng-container i18n="@@ui_baaddf70fb5d">Type</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'capacity'"><ng-container i18n="@@ui_ae65d096550f">Capacity</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'free'"><ng-container i18n="@@ui_f411a1fb6275">Free</ng-container></clr-dg-column>
      @if (showHost()) {
        <clr-dg-column [clrDgField]="'host'"><ng-container i18n="@@ui_4a823118b9ba">Host</ng-container></clr-dg-column>
      }

      <clr-dg-placeholder><ng-container i18n="@@ui_d0dbb1f68087">No datastores found</ng-container></clr-dg-placeholder>

      <clr-dg-row *clrDgItems="let row of rows(); trackBy: trackRow" [clrDgItem]="row">
        <clr-dg-cell>
          <app-object-icon shape="storage" />
          <a [routerLink]="['/datastore', row.hostId, row.name]">{{ row.name }}</a>
        </clr-dg-cell>
        <clr-dg-cell>
          <cds-icon [shape]="row.status === 'Normal' ? 'success-standard' : 'error-standard'" [status]="row.status === 'Normal' ? 'success' : 'danger'" solid size="14"></cds-icon>
          {{ row.status }}
        </clr-dg-cell>
        <clr-dg-cell>{{ row.type }}</clr-dg-cell>
        <clr-dg-cell>{{ row.capacity | bytes }}</clr-dg-cell>
        <clr-dg-cell>{{ row.free | bytes }}</clr-dg-cell>
        @if (showHost()) {
          <clr-dg-cell><a [routerLink]="['/host', row.hostId]">{{ row.host }}</a></clr-dg-cell>
        }
      </clr-dg-row>

      <clr-dg-footer>{{ rows().length }} items</clr-dg-footer>
    </clr-datagrid>
  `,
})
export class DatastoreGridComponent {
  readonly datastores = input.required<HostScoped<Datastore>[]>();
  readonly showHost = input(false);

  protected readonly rows = computed<DatastoreRow[]>(() =>
    this.datastores().map(({ host, item }) => ({
      hostId: host.id,
      host: host.name,
      name: item.name,
      status: item.accessible ? 'Normal' : $localize`:@@ui_3f0806bdeddb:Inaccessible`,
      type: item.type,
      capacity: item.capacity_bytes,
      free: item.free_bytes,
    })),
  );

  protected trackRow(_: number, row: DatastoreRow): string {
    return `${row.hostId}/${row.name}`;
  }
}
