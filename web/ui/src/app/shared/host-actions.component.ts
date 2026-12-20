import { Component, inject, input } from '@angular/core';
import { ClarityModule } from '@clr/angular';

import { ActionsService, DialogService, Host } from '../core';

/** The ACTIONS dropdown of an ESXi host. */
@Component({
  selector: 'app-host-actions',
  imports: [ClarityModule],
  template: `
    <clr-dropdown>
      <button class="btn btn-link btn-sm fc-actions" clrDropdownTrigger>
        <ng-container i18n="@@ui_ff8059dc6752">Actions</ng-container> <cds-icon shape="angle" direction="down" size="12"></cds-icon>
      </button>
      <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
        <h4 class="dropdown-header">Actions - {{ host().name }}</h4>
        <button clrDropdownItem [clrDisabled]="!connected()" (click)="dialogs.newVm.set({ hostId: host().id })"><ng-container i18n="@@ui_5dd0dbf357a5">New Virtual Machine...</ng-container></button>
        <button clrDropdownItem [clrDisabled]="!connected()" (click)="dialogs.isoDownload.set({ hostId: host().id })"><ng-container i18n="@@ui_76f288633a86">Download ISO to Datastore...</ng-container></button>
        <div class="dropdown-divider" role="separator"></div>
        <clr-dropdown>
          <button clrDropdownTrigger><ng-container i18n="@@ui_639a40e82b9a">Connection</ng-container></button>
          <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
            <button clrDropdownItem (click)="actions.testHost(host())"><ng-container i18n="@@ui_c02977b07ec9">Test Connection</ng-container></button>
            <button clrDropdownItem (click)="dialogs.hostForm.set({ host: host() })"><ng-container i18n="@@ui_acdf3fe1bcf6">Edit Connection Settings...</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <clr-dropdown>
          <button clrDropdownTrigger><ng-container i18n="@@ui_e5eb77edf7bf">Maintenance Mode</ng-container></button>
          <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
            <button clrDropdownItem [clrDisabled]="!connected() || maintenance()" (click)="actions.setMaintenance(host(), true)"><ng-container i18n="@@ui_b8af608171c9">Enter Maintenance Mode</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!connected() || !maintenance()" (click)="actions.setMaintenance(host(), false)"><ng-container i18n="@@ui_41d196825143">Exit Maintenance Mode</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <clr-dropdown>
          <button clrDropdownTrigger><ng-container i18n="@@ui_848e96567d6b">Power</ng-container></button>
          <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
            <button clrDropdownItem [clrDisabled]="!connected()" (click)="actions.hostPower(host(), 'reboot')"><ng-container i18n="@@ui_fba023ca78eb">Reboot</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!connected()" (click)="actions.hostPower(host(), 'shutdown')"><ng-container i18n="@@ui_3e45a33d2260">Shut Down</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <div class="dropdown-divider" role="separator"></div>
        <button clrDropdownItem (click)="actions.removeHost(host())"><ng-container i18n="@@ui_d927b086662d">Remove from Inventory</ng-container></button>
      </clr-dropdown-menu>
    </clr-dropdown>
  `,
})
export class HostActionsComponent {
  protected readonly actions = inject(ActionsService);
  protected readonly dialogs = inject(DialogService);

  readonly host = input.required<Host>();

  protected maintenance(): boolean {
    return !!this.host().status?.maintenance_mode;
  }

  protected connected(): boolean {
    return !!this.host().status?.connected;
  }
}
