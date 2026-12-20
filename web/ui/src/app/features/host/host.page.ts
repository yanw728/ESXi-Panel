import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { ClarityModule } from '@clr/angular';

import { ActionsService, DialogService, InventoryService, UptimePipe, formatBytes, formatMb } from '../../core';
import { DatastoreGridComponent } from '../../shared/datastore-grid.component';
import { HostActionsComponent } from '../../shared/host-actions.component';
import { MonitorPanelComponent } from '../../shared/monitor-panel.component';
import { NotFoundComponent } from '../../shared/not-found.component';
import { ObjectHeaderComponent, ObjectTab } from '../../shared/object-header.component';
import { UsageMeterComponent } from '../../shared/usage-meter.component';
import { VmGridComponent } from '../../shared/vm-grid.component';
import { HostConfigureComponent } from './host-configure.component';
import { HostNetworkComponent } from './host-network.component';

const TABS: ObjectTab[] = [
  { id: 'summary', label: $localize`:@@ui_8e76a94ac832:Summary` },
  { id: 'monitor', label: $localize`:@@ui_4c2e1df4570b:Monitor` },
  { id: 'configure', label: $localize`:@@ui_6defafa2caa6:Configure` },
  { id: 'vms', label: $localize`:@@ui_ad72518f321b:VMs` },
  { id: 'datastores', label: $localize`:@@ui_7b180047ed91:Datastores` },
  { id: 'networks', label: $localize`:@@ui_ab2c47c3c77f:Networks` },
];

@Component({
  selector: 'app-host-page',
  imports: [
    ClarityModule,
    DatePipe,
    UptimePipe,
    ObjectHeaderComponent,
    HostActionsComponent,
    UsageMeterComponent,
    VmGridComponent,
    DatastoreGridComponent,
    NotFoundComponent,
    MonitorPanelComponent,
    HostConfigureComponent,
    HostNetworkComponent,
  ],
  template: `
    @if (host(); as h) {
      <div class="fc-page">
        <app-object-header icon="host" [title]="h.name" [host]="h" [base]="['/host', h.id]" [tabs]="tabs">
          <app-host-actions [host]="h" />
        </app-object-header>

        <div class="fc-page-body">
          @if (!h.status?.connected) {
            <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
              <clr-alert-item>
                <span class="alert-text">Host is not responding: {{ h.status?.last_error || 'connection failed' }}</span>
                <div class="alert-actions">
                  <button class="btn alert-action" (click)="dialogs.hostForm.set({ host: h })"><ng-container i18n="@@ui_247e639b8ba5">Edit Connection Settings</ng-container></button>
                </div>
              </clr-alert-item>
            </clr-alert>
          }

          @switch (tab()) {
            @case ('monitor') {
              <app-monitor-panel [hostId]="h.id" />
            }
            @case ('vms') {
              <div class="fc-toolbar">
                <button class="btn btn-sm btn-outline" [disabled]="!h.status?.connected" (click)="dialogs.newVm.set({ hostId: h.id })">
                  <cds-icon shape="plus"></cds-icon> <ng-container i18n="@@ui_4fa7cbbdf333">New Virtual Machine</ng-container>
                </button>
              </div>
              <app-vm-grid [vms]="vms()" />
            }
            @case ('datastores') {
              <app-datastore-grid [datastores]="datastores()" />
            }
            @case ('networks') {
              <app-host-network [hostId]="h.id" />
            }
            @case ('configure') {
              <app-host-configure [host]="h" />
            }
            @default {
              @if (h.status; as st) {
                <div class="fc-cards">
                  <div class="card">
                    <div class="card-header"><ng-container i18n="@@ui_49935a26b9d3">Host Details</ng-container></div>
                    <div class="card-block">
                      <dl class="fc-props">
                        <dt><ng-container i18n="@@ui_c54a6ec8eae2">Hypervisor</ng-container></dt>
                        <dd>{{ st.product }} {{ st.version }}{{ st.build ? ', ' + st.build : '' }}</dd>
                        <dt><ng-container i18n="@@ui_403722e7ae42">Processor Type</ng-container></dt>
                        <dd>{{ st.cpu_model || '--' }}</dd>
                        <dt><ng-container i18n="@@ui_c63970050c00">Processor Sockets</ng-container></dt>
                        <dd>{{ st.cpus || '--' }}</dd>
                        <dt><ng-container i18n="@@ui_7bff6181add2">Cores</ng-container></dt>
                        <dd>{{ st.cpu_cores || '--' }}</dd>
                        <dt><ng-container i18n="@@ui_80f20a91e5bd">Virtual Machines</ng-container></dt>
                        <dd>{{ st.vms_total ?? 0 }} ({{ st.vms_running ?? 0 }} powered on)</dd>
                        <dt><ng-container i18n="@@ui_a3b50c476732">State</ng-container></dt>
                        <dd>{{ !st.connected ? 'Not responding' : st.maintenance_mode ? 'Maintenance Mode' : 'Connected' }}</dd>
                        <dt><ng-container i18n="@@ui_d63ab4711473">Uptime</ng-container></dt>
                        <dd>{{ st.uptime_seconds | uptime }}</dd>
                      </dl>
                    </div>
                  </div>
                  <div class="card">
                    <div class="card-header"><ng-container i18n="@@ui_cafb2a6cb8d8">Resource usage</ng-container></div>
                    <div class="card-block">
                      <dl class="fc-props cpu">
                        <dt>CPU</dt>
                        <dd>{{ st.cpu_cores || 0 }} cores{{ st.cpu_mhz ? ' x ' + st.cpu_mhz + ' MHz' : '' }}</dd>
                      </dl>
                      <app-usage-meter label="Memory" [used]="st.memory_used_mb ?? 0" [total]="st.memory_total_mb ?? 0" [format]="formatMb" />
                      <app-usage-meter label="Storage" [used]="storage().used" [total]="storage().total" [format]="formatBytes" />
                    </div>
                  </div>
                  <div class="card">
                    <div class="card-header"><ng-container i18n="@@ui_b332c3492d5e">Configuration</ng-container></div>
                    <div class="card-block">
                      <dl class="fc-props">
                        <dt><ng-container i18n="@@ui_c011d6097bfb">License</ng-container></dt>
                        <dd>{{ st.license_name || '--' }}</dd>
                        <dt><ng-container i18n="@@ui_e5eb77edf7bf">Maintenance Mode</ng-container></dt>
                        <dd>{{ st.maintenance_mode ? 'Yes' : 'No' }}</dd>
                        <dt>SSH</dt>
                        <dd>{{ st.ssh_ok ? 'Running' : 'Not available' }}</dd>
                        <dt><ng-container i18n="@@ui_6374523c490b">Boot Time</ng-container></dt>
                        <dd>{{ (st.boot_time | date: 'medium') || '--' }}</dd>
                        <dt><ng-container i18n="@@ui_56ef8f20955f">Address</ng-container></dt>
                        <dd>{{ h.address }}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              }
            }
          }
        </div>
      </div>
    } @else {
      <app-not-found kind="Host" />
    }
  `,
  styles: `
    .cpu {
      margin-bottom: 0.7rem;
    }
    .card-footer .btn {
      margin: 0;
    }
  `,
})
export class HostPage {
  private readonly inventory = inject(InventoryService);
  protected readonly actions = inject(ActionsService);
  protected readonly dialogs = inject(DialogService);
  protected readonly tabs = TABS;
  protected readonly formatMb = formatMb;
  protected readonly formatBytes = formatBytes;

  readonly hid = input.required<string>();
  readonly tab = input.required<string>();

  protected readonly host = computed(() => this.inventory.host(this.hid()));
  protected readonly vms = computed(() => this.inventory.vmsByHost()[this.hid()] ?? []);
  protected readonly datastores = computed(() => this.inventory.allDatastores().filter((d) => d.host.id === this.hid()));
  protected readonly storage = computed(() => {
    const total = this.datastores().reduce((s, d) => s + d.item.capacity_bytes, 0);
    const free = this.datastores().reduce((s, d) => s + d.item.free_bytes, 0);
    return { total, used: total - free };
  });
}
