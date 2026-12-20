import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { ActionsService, DialogService, InventoryService, MbPipe, PowerPipe, Vm } from '../core';
import { ObjectIconComponent } from './object-icon.component';

interface VmRow {
  vm: Vm;
  name: string;
  state: string;
  guest: string;
  ip: string;
  cpus: number;
  memory: number;
  hostCpu: number;
  hostMem: number;
  host: string;
}

/** Virtual machine list, shared by every "VMs" tab. */
@Component({
  selector: 'app-vm-grid',
  imports: [ClarityModule, RouterLink, ObjectIconComponent, MbPipe, PowerPipe],
  template: `
    <clr-datagrid class="datagrid-compact" [clrDgLoading]="loading()">
      <clr-dg-column [clrDgField]="'name'" [clrDgSortOrder]="1"><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></clr-dg-column>
      <clr-dg-column [clrDgField]="'state'"><ng-container i18n="@@ui_a3b50c476732">State</ng-container></clr-dg-column>
      <clr-dg-column [clrDgField]="'guest'"><ng-container i18n="@@ui_ec75f2154255">Guest OS</ng-container></clr-dg-column>
      <clr-dg-column [clrDgField]="'ip'"><ng-container i18n="@@ui_3c3de0c91c5f">IP Address</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'cpus'"><ng-container i18n="@@ui_c3f194159e0a">CPUs</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'memory'"><ng-container i18n="@@ui_d40c2ab848fd">Memory Size</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'hostCpu'"><ng-container i18n="@@ui_aee424d70682">Host CPU</ng-container></clr-dg-column>
      <clr-dg-column [clrDgSortBy]="'hostMem'"><ng-container i18n="@@ui_7a7ea2295a98">Host Mem</ng-container></clr-dg-column>
      @if (showHost()) {
        <clr-dg-column [clrDgField]="'host'"><ng-container i18n="@@ui_4a823118b9ba">Host</ng-container></clr-dg-column>
      }

      <clr-dg-placeholder>No virtual machines found</clr-dg-placeholder>

      <clr-dg-row *clrDgItems="let row of rows(); trackBy: trackRow" [clrDgItem]="row">
        <clr-dg-action-overflow>
          <button class="action-item" [disabled]="row.vm.power_state === 'poweredOn' || !!row.vm.template" (click)="actions.vmPower(row.vm, 'on')"><ng-container i18n="@@ui_feff8bf79265">Power On</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOn'" (click)="actions.vmPower(row.vm, 'suspend')"><ng-container i18n="@@ui_4948e134182f">Suspend</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOn'" (click)="actions.vmPower(row.vm, 'shutdown_guest')"><ng-container i18n="@@ui_70d27d4f12a1">Shut Down Guest OS</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOn'" (click)="actions.vmPower(row.vm, 'off')"><ng-container i18n="@@ui_2c8d5531091c">Power Off</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOn'" (click)="actions.openConsole(row.vm)"><ng-container i18n="@@ui_f4063d1b2a07">Open console</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOn'" (click)="actions.openConsoleTab(row.vm.host_id, row.vm.id)"><ng-container i18n="@@ui_87734809f6e8">Open console in a new tab</ng-container></button>
          <button class="action-item" (click)="dialogs.takeSnapshot.set(row.vm)"><ng-container i18n="@@ui_082fa92ea487">Take Snapshot...</ng-container></button>
          <button class="action-item" [disabled]="row.vm.power_state !== 'poweredOff'" (click)="dialogs.cloneVm.set({ vm: row.vm, template: false })"><ng-container i18n="@@ui_58cc99a83989">Clone...</ng-container></button>
          <button class="action-item" (click)="dialogs.migrateVm.set(row.vm)"><ng-container i18n="@@ui_1c1ed011b575">Migrate...</ng-container></button>
          <button class="action-item" (click)="dialogs.editVm.set(row.vm)"><ng-container i18n="@@ui_c7ba98d09c83">Edit Settings...</ng-container></button>
          <button class="action-item" (click)="actions.deleteVm(row.vm)"><ng-container i18n="@@ui_36f5f91a5e91">Delete from Disk</ng-container></button>
        </clr-dg-action-overflow>
        <clr-dg-cell>
          <app-object-icon shape="vm" [vm]="row.vm" />
          <a [routerLink]="['/vm', row.vm.host_id, row.vm.id]">{{ row.name }}</a>
        </clr-dg-cell>
        <clr-dg-cell>{{ row.vm.template ? 'Template' : (row.vm.power_state | power) }}</clr-dg-cell>
        <clr-dg-cell>{{ row.guest }}</clr-dg-cell>
        <clr-dg-cell>{{ row.ip }}</clr-dg-cell>
        <clr-dg-cell>{{ row.cpus }}</clr-dg-cell>
        <clr-dg-cell>{{ row.memory | mb }}</clr-dg-cell>
        <clr-dg-cell>{{ row.hostCpu }} MHz</clr-dg-cell>
        <clr-dg-cell>{{ row.hostMem | mb }}</clr-dg-cell>
        @if (showHost()) {
          <clr-dg-cell><a [routerLink]="['/host', row.vm.host_id]">{{ row.host }}</a></clr-dg-cell>
        }
      </clr-dg-row>

      <clr-dg-footer>{{ rows().length }} items</clr-dg-footer>
    </clr-datagrid>
  `,
})
export class VmGridComponent {
  protected readonly actions = inject(ActionsService);
  protected readonly dialogs = inject(DialogService);
  private readonly inventory = inject(InventoryService);

  readonly vms = input.required<Vm[]>();
  readonly showHost = input(false);
  readonly loading = input(false);
  /** Free-text filter coming from the global search box. */
  readonly filter = input('');

  protected readonly rows = computed<VmRow[]>(() => {
    const q = this.filter().trim().toLowerCase();
    return this.vms()
      .map((vm) => ({
        vm,
        name: vm.name,
        state: vm.power_state,
        guest: vm.guest_full_name || vm.guest_id || '',
        ip: vm.ip_address ?? '',
        cpus: vm.num_cpus,
        memory: vm.memory_mb,
        hostCpu: vm.cpu_usage_mhz ?? 0,
        hostMem: vm.host_memory_mb ?? 0,
        host: this.inventory.hostName(vm.host_id),
      }))
      .filter((r) => !q || [r.name, r.guest, r.ip, r.host].some((s) => s.toLowerCase().includes(q)));
  });

  protected trackRow(_: number, row: VmRow): string {
    return `${row.vm.host_id}/${row.vm.id}`;
  }
}
