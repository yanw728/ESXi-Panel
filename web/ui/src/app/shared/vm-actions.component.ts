import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { ActionsService, DialogService, Vm } from '../core';

/** The ACTIONS dropdown of a virtual machine. */
@Component({
  selector: 'app-vm-actions',
  imports: [ClarityModule],
  template: `
    <clr-dropdown>
      <button class="btn btn-link btn-sm fc-actions" clrDropdownTrigger>
        <ng-container i18n="@@ui_ff8059dc6752">Actions</ng-container> <cds-icon shape="angle" direction="down" size="12"></cds-icon>
      </button>
      <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
        <h4 class="dropdown-header">Actions - {{ vm().name }}</h4>
        @if (vm().template) {
          <button clrDropdownItem (click)="dialogs.cloneVm.set({ vm: vm(), template: false })"><ng-container i18n="@@ui_35f9424bf942">New VM from This Template...</ng-container></button>
          <button clrDropdownItem (click)="actions.setTemplate(vm(), false)"><ng-container i18n="@@ui_f12edd298eaa">Convert to Virtual Machine</ng-container></button>
          <div class="dropdown-divider" role="separator"></div>
        }
        <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.openConsole(vm())"><ng-container i18n="@@ui_f4063d1b2a07">Open console</ng-container></button>
        <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.openConsoleTab(vm().host_id, vm().id)"><ng-container i18n="@@ui_87734809f6e8">Open console in a new tab</ng-container></button>
        <div class="dropdown-divider" role="separator"></div>
        <clr-dropdown>
          <button clrDropdownTrigger><ng-container i18n="@@ui_848e96567d6b">Power</ng-container></button>
          <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
            <button clrDropdownItem [clrDisabled]="on() || !!vm().template" (click)="actions.vmPower(vm(), 'on')"><ng-container i18n="@@ui_feff8bf79265">Power On</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'off')"><ng-container i18n="@@ui_2c8d5531091c">Power Off</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'suspend')"><ng-container i18n="@@ui_4948e134182f">Suspend</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'reset')"><ng-container i18n="@@ui_daee7606b339">Reset</ng-container></button>
            <div class="dropdown-divider" role="separator"></div>
            <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'shutdown_guest')"><ng-container i18n="@@ui_70d27d4f12a1">Shut Down Guest OS</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'reboot_guest')"><ng-container i18n="@@ui_03dca5e11c35">Restart Guest OS</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <clr-dropdown>
          <button clrDropdownTrigger><ng-container i18n="@@ui_f187f78e07ef">Snapshots</ng-container></button>
          <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
            <button clrDropdownItem (click)="dialogs.takeSnapshot.set(vm())"><ng-container i18n="@@ui_082fa92ea487">Take Snapshot...</ng-container></button>
            <button clrDropdownItem (click)="manageSnapshots()"><ng-container i18n="@@ui_5b2724d58102">Manage Snapshots</ng-container></button>
            <button clrDropdownItem [clrDisabled]="!vm().snapshot_count" (click)="actions.removeAllSnapshots(vm())"><ng-container i18n="@@ui_ea2667b2cd33">Delete All Snapshots</ng-container></button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <div class="dropdown-divider" role="separator"></div>
        @if (!vm().template) {
          <clr-dropdown>
            <button clrDropdownTrigger><ng-container i18n="@@ui_5779f32fab00">Clone</ng-container></button>
            <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
              <button clrDropdownItem [clrDisabled]="!off()" (click)="dialogs.cloneVm.set({ vm: vm(), template: false })"><ng-container i18n="@@ui_274b787e9d6e">Clone to Virtual Machine...</ng-container></button>
              <button clrDropdownItem [clrDisabled]="!off()" (click)="dialogs.cloneVm.set({ vm: vm(), template: true })"><ng-container i18n="@@ui_95ed9e7861dd">Clone to Template...</ng-container></button>
              <button clrDropdownItem [clrDisabled]="!off()" (click)="actions.setTemplate(vm(), true)"><ng-container i18n="@@ui_af3fa48ea21b">Convert to Template</ng-container></button>
            </clr-dropdown-menu>
          </clr-dropdown>
        }
        @if (!vm().template) {
          <clr-dropdown>
            <button clrDropdownTrigger><ng-container i18n="@@ui_838557924a5c">Backup</ng-container></button>
            <clr-dropdown-menu *clrIfOpen clrPosition="right-top">
              <button clrDropdownItem (click)="dialogs.protectVm.set({ vm: vm(), schedule: false })"><ng-container i18n="@@ui_52d4096e72a5">Back Up Now...</ng-container></button>
              <button clrDropdownItem (click)="dialogs.protectVm.set({ vm: vm(), schedule: true })"><ng-container i18n="@@ui_69a4ac744489">Schedule Backup or Snapshot...</ng-container></button>
            </clr-dropdown-menu>
          </clr-dropdown>
        }
        <button clrDropdownItem (click)="dialogs.migrateVm.set(vm())"><ng-container i18n="@@ui_1c1ed011b575">Migrate...</ng-container></button>
        <button clrDropdownItem (click)="dialogs.relocateVm.set(vm())"><ng-container i18n="@@ui_22fd52db7aa7">Relocate...</ng-container></button>
        <button clrDropdownItem (click)="dialogs.editVm.set(vm())"><ng-container i18n="@@ui_c7ba98d09c83">Edit Settings...</ng-container></button>
        <div class="dropdown-divider" role="separator"></div>
        <button clrDropdownItem (click)="actions.deleteVm(vm())"><ng-container i18n="@@ui_36f5f91a5e91">Delete from Disk</ng-container></button>
      </clr-dropdown-menu>
    </clr-dropdown>
  `,
})
export class VmActionsComponent {
  protected readonly actions = inject(ActionsService);
  protected readonly dialogs = inject(DialogService);
  private readonly router = inject(Router);

  readonly vm = input.required<Vm>();

  protected on(): boolean {
    return this.vm().power_state === 'poweredOn';
  }

  protected off(): boolean {
    return this.vm().power_state === 'poweredOff';
  }

  protected manageSnapshots(): void {
    void this.router.navigate(['/vm', this.vm().host_id, this.vm().id, 'snapshots']);
  }
}
