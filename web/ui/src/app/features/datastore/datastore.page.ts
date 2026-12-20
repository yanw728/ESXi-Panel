import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { DialogService, InventoryService, formatBytes } from '../../core';
import { NotFoundComponent } from '../../shared/not-found.component';
import { ObjectHeaderComponent, ObjectTab } from '../../shared/object-header.component';
import { UsageMeterComponent } from '../../shared/usage-meter.component';
import { VmGridComponent } from '../../shared/vm-grid.component';
import { DatastoreFilesComponent } from './datastore-files.component';
import { DatastoreHealthComponent } from './datastore-health.component';

const TABS: ObjectTab[] = [
  { id: 'summary', label: $localize`:@@ui_8e76a94ac832:Summary` },
  { id: 'files', label: $localize`:@@ui_abc7e9892806:Files` },
  { id: 'vms', label: $localize`:@@ui_ad72518f321b:VMs` },
];

@Component({
  selector: 'app-datastore-page',
  imports: [ClarityModule, RouterLink, ObjectHeaderComponent, UsageMeterComponent, VmGridComponent, NotFoundComponent, DatastoreFilesComponent, DatastoreHealthComponent],
  template: `
    @if (entry(); as e) {
      <div class="fc-page">
        <app-object-header icon="storage" [title]="e.item.name" [base]="['/datastore', e.host.id, e.item.name]" [tabs]="tabs">
          <clr-dropdown>
            <button class="btn btn-link btn-sm fc-actions" clrDropdownTrigger>
              <ng-container i18n="@@ui_ff8059dc6752">Actions</ng-container> <cds-icon shape="angle" direction="down" size="12"></cds-icon>
            </button>
            <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
              <h4 class="dropdown-header">Actions - {{ e.item.name }}</h4>
              <button clrDropdownItem [routerLink]="['/datastore', e.host.id, e.item.name, 'files']"><ng-container i18n="@@ui_edb76fbee38a">Browse Files</ng-container></button>
              <button clrDropdownItem (click)="dialogs.isoDownload.set({ hostId: e.host.id, datastore: e.item.name })"><ng-container i18n="@@ui_76f288633a86">Download ISO to Datastore...</ng-container></button>
            </clr-dropdown-menu>
          </clr-dropdown>
        </app-object-header>

        <div class="fc-page-body">
          @switch (tab()) {
            @case ('files') {
              <app-datastore-files [hostId]="e.host.id" [datastore]="e.item.name" />
            }
            @case ('vms') {
              <app-vm-grid [vms]="vms()" />
            }
            @default {
              <div class="fc-cards">
                <div class="card">
                  <div class="card-header"><ng-container i18n="@@ui_45989de49fb7">Details</ng-container></div>
                  <div class="card-block">
                    <dl class="fc-props">
                      <dt><ng-container i18n="@@ui_baaddf70fb5d">Type</ng-container></dt>
                      <dd>{{ e.item.type || '--' }}</dd>
                      <dt><ng-container i18n="@@ui_920e413c7d41">Status</ng-container></dt>
                      <dd>{{ e.item.accessible ? 'Normal' : 'Inaccessible' }}</dd>
                      <dt><ng-container i18n="@@ui_4a823118b9ba">Host</ng-container></dt>
                      <dd><a [routerLink]="['/host', e.host.id]">{{ e.host.name }}</a></dd>
                      <dt><ng-container i18n="@@ui_80f20a91e5bd">Virtual Machines</ng-container></dt>
                      <dd>{{ vms().length }}</dd>
                      <dt>URL</dt>
                      <dd>{{ e.item.url || '--' }}</dd>
                    </dl>
                  </div>
                </div>
                <div class="card">
                  <div class="card-header"><ng-container i18n="@@ui_cafb2a6cb8d8">Resource usage</ng-container></div>
                  <div class="card-block">
                    <app-usage-meter label="Storage" [used]="e.item.capacity_bytes - e.item.free_bytes" [total]="e.item.capacity_bytes" [format]="formatBytes" />
                  </div>
                </div>
                <div class="card">
                  <div class="card-header"><ng-container i18n="@@ui_62772dfde765">Disk Health</ng-container></div>
                  <div class="card-block">
                    <app-datastore-health [hostId]="e.host.id" [datastore]="e.item.name" />
                  </div>
                </div>
              </div>
            }
          }
        </div>
      </div>
    } @else {
      <app-not-found kind="Datastore" />
    }
  `,
})
export class DatastorePage {
  private readonly inventory = inject(InventoryService);
  protected readonly dialogs = inject(DialogService);
  protected readonly tabs = TABS;
  protected readonly formatBytes = formatBytes;

  readonly hid = input.required<string>();
  readonly name = input.required<string>();
  readonly tab = input.required<string>();

  protected readonly entry = computed(() => this.inventory.allDatastores().find((d) => d.host.id === this.hid() && d.item.name === this.name()));
  protected readonly vms = computed(() => (this.inventory.vmsByHost()[this.hid()] ?? []).filter((vm) => (vm.datastores ?? []).includes(this.name())));
}
