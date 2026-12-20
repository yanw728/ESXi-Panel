import { Component, computed, inject, input } from '@angular/core';
import { ClarityModule } from '@clr/angular';

import { DialogService, InventoryService, formatBytes, formatMb } from '../../core';
import { DatastoreGridComponent } from '../../shared/datastore-grid.component';
import { HostGridComponent } from '../../shared/host-grid.component';
import { NetworkGridComponent } from '../../shared/network-grid.component';
import { ObjectHeaderComponent, ObjectTab } from '../../shared/object-header.component';
import { UsageMeterComponent } from '../../shared/usage-meter.component';
import { VmGridComponent } from '../../shared/vm-grid.component';
import { AlarmsComponent } from '../../shared/alarms.component';
import { ProtectionComponent } from './protection.component';

const TABS: ObjectTab[] = [
  { id: 'summary', label: $localize`:@@ui_8e76a94ac832:Summary` },
  { id: 'hosts', label: $localize`:@@ui_bba9af131107:Hosts` },
  { id: 'vms', label: $localize`:@@ui_ad72518f321b:VMs` },
  { id: 'datastores', label: $localize`:@@ui_7b180047ed91:Datastores` },
  { id: 'networks', label: $localize`:@@ui_ab2c47c3c77f:Networks` },
  { id: 'backups', label: $localize`:@@ui_3334fee2c77f:Backups` },
  { id: 'schedules', label: $localize`:@@ui_8a9c2a741bc6:Scheduled Tasks` },
];

/** The inventory root: totals, capacity and alarms across all registered hosts. */
@Component({
  selector: 'app-root-page',
  imports: [ClarityModule, ObjectHeaderComponent, UsageMeterComponent, HostGridComponent, VmGridComponent, DatastoreGridComponent, NetworkGridComponent, ProtectionComponent, AlarmsComponent],
  template: `
    <div class="fc-page">
      <app-object-header icon="building" i18n-title="@@ui_250ef2db3435" title="Hostwarden" [base]="['/root']" [tabs]="tabs">
        <clr-dropdown>
          <button class="btn btn-link btn-sm fc-actions" clrDropdownTrigger>
            <ng-container i18n="@@ui_ff8059dc6752">Actions</ng-container> <cds-icon shape="angle" direction="down" size="12"></cds-icon>
          </button>
          <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
            <h4 class="dropdown-header"><ng-container i18n="@@ui_fbec5781c64a">Actions - Hostwarden</ng-container></h4>
            <button clrDropdownItem (click)="dialogs.hostForm.set({})"><ng-container i18n="@@ui_8edadd922dbd">Add Host...</ng-container></button>
            <button clrDropdownItem [clrDisabled]="stats().hostsConnected === 0" (click)="dialogs.newVm.set({})"><ng-container i18n="@@ui_5dd0dbf357a5">New Virtual Machine...</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
      </app-object-header>

      <div class="fc-page-body">
        @switch (tab()) {
          @case ('hosts') {
            <app-host-grid [hosts]="inventory.hosts()" />
          }
          @case ('vms') {
            <app-vm-grid [vms]="inventory.allVms()" [showHost]="true" [loading]="!inventory.loaded()" [filter]="q() ?? ''" />
          }
          @case ('datastores') {
            <app-datastore-grid [datastores]="inventory.allDatastores()" [showHost]="true" />
          }
          @case ('backups') {
            <app-protection view="backups" />
          }
          @case ('schedules') {
            <app-protection view="schedules" />
          }
          @case ('networks') {
            <app-network-grid [networks]="inventory.allNetworks()" [showHost]="true" />
          }
          @default {
            @if (inventory.error()) {
              <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
                <clr-alert-item><span class="alert-text">{{ inventory.error() }}</span></clr-alert-item>
              </clr-alert>
            }
            @if (inventory.loaded() && inventory.hosts().length === 0) {
              <clr-alert clrAlertType="info" [clrAlertClosable]="false">
                <clr-alert-item>
                  <span class="alert-text"><ng-container i18n="@@ui_333c0d38011b">No ESXi hosts are registered yet.</ng-container></span>
                  <div class="alert-actions"><button class="btn alert-action" (click)="dialogs.hostForm.set({})"><ng-container i18n="@@ui_51916209ddc5">Add Host</ng-container></button></div>
                </clr-alert-item>
              </clr-alert>
            }
            <div class="fc-cards">
              <div class="card">
                <div class="card-header"><ng-container i18n="@@ui_f700e2fb4728">Alarms</ng-container></div>
                <div class="card-block">
                  <app-alarms />
                </div>
              </div>
              <div class="card">
                <div class="card-header"><ng-container i18n="@@ui_758f487fe8e9">Inventory</ng-container></div>
                <div class="card-block">
                  <dl class="fc-props">
                    <dt><ng-container i18n="@@ui_bba9af131107">Hosts</ng-container></dt>
                    <dd>{{ stats().hosts }} ({{ stats().hostsConnected }} connected)</dd>
                    <dt><ng-container i18n="@@ui_80f20a91e5bd">Virtual Machines</ng-container></dt>
                    <dd>{{ stats().vms }}</dd>
                    <dt><ng-container i18n="@@ui_6a06e33acb25">Powered On</ng-container></dt>
                    <dd>{{ stats().vmsOn }}</dd>
                    <dt><ng-container i18n="@@ui_f661bdfdbede">Powered Off</ng-container></dt>
                    <dd>{{ stats().vmsOff }}</dd>
                    <dt><ng-container i18n="@@ui_e392a3891c07">Suspended</ng-container></dt>
                    <dd>{{ stats().vmsSuspended }}</dd>
                    <dt><ng-container i18n="@@ui_7b180047ed91">Datastores</ng-container></dt>
                    <dd>{{ inventory.allDatastores().length }}</dd>
                    <dt><ng-container i18n="@@ui_ab2c47c3c77f">Networks</ng-container></dt>
                    <dd>{{ inventory.allNetworks().length }}</dd>
                  </dl>
                </div>
              </div>
              <div class="card">
                <div class="card-header"><ng-container i18n="@@ui_cafb2a6cb8d8">Resource usage</ng-container></div>
                <div class="card-block">
                  <dl class="fc-props cpu">
                    <dt>CPU</dt>
                    <dd>{{ stats().cores }} cores</dd>
                  </dl>
                  <app-usage-meter label="Memory" [used]="stats().memUsed" [total]="stats().memTotal" [format]="formatMb" />
                  <app-usage-meter label="Storage" [used]="stats().storageUsed" [total]="stats().storageTotal" [format]="formatBytes" />
                </div>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .cpu {
      margin-bottom: 0.7rem;
    }
  `,
})
export class RootPage {
  protected readonly inventory = inject(InventoryService);
  protected readonly dialogs = inject(DialogService);
  protected readonly tabs = TABS;
  protected readonly formatMb = formatMb;
  protected readonly formatBytes = formatBytes;

  readonly tab = input.required<string>();
  /** Global search text (query parameter). */
  readonly q = input<string>();

  protected readonly stats = computed(() => {
    const hosts = this.inventory.hosts();
    const connected = hosts.filter((h) => h.status?.connected);
    const vms = this.inventory.allVms();
    // A datastore shared by several hosts is listed once per host: count it once.
    const stores = new Map(this.inventory.allDatastores().map((d) => [d.item.url || `${d.host.id}/${d.item.name}`, d.item]));
    let storageTotal = 0;
    let storageFree = 0;
    for (const d of stores.values()) {
      storageTotal += d.capacity_bytes;
      storageFree += d.free_bytes;
    }
    return {
      hosts: hosts.length,
      hostsConnected: connected.length,
      vms: vms.length,
      vmsOn: vms.filter((v) => v.power_state === 'poweredOn').length,
      vmsOff: vms.filter((v) => v.power_state === 'poweredOff').length,
      vmsSuspended: vms.filter((v) => v.power_state === 'suspended').length,
      cores: connected.reduce((s, h) => s + (h.status?.cpu_cores ?? 0), 0),
      memUsed: connected.reduce((s, h) => s + (h.status?.memory_used_mb ?? 0), 0),
      memTotal: connected.reduce((s, h) => s + (h.status?.memory_total_mb ?? 0), 0),
      storageUsed: storageTotal - storageFree,
      storageTotal,
    };
  });
}
