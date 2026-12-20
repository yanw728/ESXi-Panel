import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { ActionsService, DialogService, Vm } from '../core';

/** Flattened VM toolbar: power shortcuts, then every former ACTIONS item. Groups with children open on click. */
@Component({
  selector: 'app-vm-actions',
  imports: [ClarityModule],
  template: `
    <div class="toolbar" role="toolbar">
      <button
        type="button"
        class="btn btn-icon btn-link btn-sm quick"
        i18n-title="@@ui_feff8bf79265"
        title="Power On"
        [disabled]="on() || !!vm().template"
        (click)="actions.vmPower(vm(), 'on')"
      >
        <cds-icon shape="play" solid status="success"></cds-icon>
      </button>
      <button
        type="button"
        class="btn btn-icon btn-link btn-sm quick"
        i18n-title="@@ui_4948e134182f"
        title="Suspend"
        [disabled]="!on()"
        (click)="actions.vmPower(vm(), 'suspend')"
      >
        <cds-icon shape="pause" solid status="warning"></cds-icon>
      </button>
      <button
        type="button"
        class="btn btn-icon btn-link btn-sm quick"
        i18n-title="@@ui_2c8d5531091c"
        title="Power Off"
        [disabled]="!on()"
        (click)="actions.vmPower(vm(), 'off')"
      >
        <cds-icon shape="stop" solid status="danger"></cds-icon>
      </button>

      <span class="divider"></span>

      @if (vm().template) {
        <button type="button" class="btn btn-link btn-sm action" (click)="dialogs.cloneVm.set({ vm: vm(), template: false })">
          <cds-icon shape="plus"></cds-icon>
          <ng-container i18n="@@ui_35f9424bf942">New VM from This Template...</ng-container>
        </button>
        <button type="button" class="btn btn-link btn-sm action" (click)="actions.setTemplate(vm(), false)">
          <cds-icon shape="vm"></cds-icon>
          <ng-container i18n="@@ui_f12edd298eaa">Convert to Virtual Machine</ng-container>
        </button>
        <span class="divider"></span>
      }

      <button type="button" class="btn btn-link btn-sm action" [disabled]="!on()" (click)="actions.openConsole(vm())">
        <cds-icon shape="display"></cds-icon>
        <ng-container i18n="@@ui_f4063d1b2a07">Open console</ng-container>
      </button>
      <button type="button" class="btn btn-link btn-sm action" [disabled]="!on()" (click)="actions.openConsoleTab(vm().host_id, vm().id)">
        <cds-icon shape="pop-out"></cds-icon>
        <ng-container i18n="@@ui_87734809f6e8">Open console in a new tab</ng-container>
      </button>

      <clr-dropdown>
        <button type="button" class="btn btn-link btn-sm action" clrDropdownTrigger>
          <cds-icon shape="power"></cds-icon>
          <ng-container i18n="@@ui_848e96567d6b">Power</ng-container>
          <cds-icon shape="angle" direction="down" size="12"></cds-icon>
        </button>
        <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
          <button clrDropdownItem [clrDisabled]="on() || !!vm().template" (click)="actions.vmPower(vm(), 'on')">
            <cds-icon shape="play" solid status="success" size="14"></cds-icon>
            <ng-container i18n="@@ui_feff8bf79265">Power On</ng-container>
          </button>
          <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'suspend')">
            <cds-icon shape="pause" solid status="warning" size="14"></cds-icon>
            <ng-container i18n="@@ui_4948e134182f">Suspend</ng-container>
          </button>
          <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'off')">
            <cds-icon shape="stop" solid status="danger" size="14"></cds-icon>
            <ng-container i18n="@@ui_2c8d5531091c">Power Off</ng-container>
          </button>
          <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'reset')">
            <cds-icon shape="refresh" size="14"></cds-icon>
            <ng-container i18n="@@ui_daee7606b339">Reset</ng-container>
          </button>
          <div class="dropdown-divider" role="separator"></div>
          <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'shutdown_guest')">
            <cds-icon shape="power" size="14"></cds-icon>
            <ng-container i18n="@@ui_70d27d4f12a1">Shut Down Guest OS</ng-container>
          </button>
          <button clrDropdownItem [clrDisabled]="!on()" (click)="actions.vmPower(vm(), 'reboot_guest')">
            <cds-icon shape="replay-one" size="14"></cds-icon>
            <ng-container i18n="@@ui_03dca5e11c35">Restart Guest OS</ng-container>
          </button>
        </clr-dropdown-menu>
      </clr-dropdown>

      <clr-dropdown>
        <button type="button" class="btn btn-link btn-sm action" clrDropdownTrigger>
          <cds-icon shape="camera"></cds-icon>
          <ng-container i18n="@@ui_f187f78e07ef">Snapshots</ng-container>
          <cds-icon shape="angle" direction="down" size="12"></cds-icon>
        </button>
        <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
          <button clrDropdownItem (click)="dialogs.takeSnapshot.set(vm())">
            <cds-icon shape="camera" size="14"></cds-icon>
            <ng-container i18n="@@ui_082fa92ea487">Take Snapshot...</ng-container>
          </button>
          <button clrDropdownItem (click)="manageSnapshots()">
            <cds-icon shape="history" size="14"></cds-icon>
            <ng-container i18n="@@ui_5b2724d58102">Manage Snapshots</ng-container>
          </button>
          <button clrDropdownItem [clrDisabled]="!vm().snapshot_count" (click)="actions.removeAllSnapshots(vm())">
            <cds-icon shape="trash" size="14"></cds-icon>
            <ng-container i18n="@@ui_ea2667b2cd33">Delete All Snapshots</ng-container>
          </button>
        </clr-dropdown-menu>
      </clr-dropdown>

      @if (!vm().template) {
        <clr-dropdown>
          <button type="button" class="btn btn-link btn-sm action" clrDropdownTrigger>
            <cds-icon shape="clone"></cds-icon>
            <ng-container i18n="@@ui_5779f32fab00">Clone</ng-container>
            <cds-icon shape="angle" direction="down" size="12"></cds-icon>
          </button>
          <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
            <button clrDropdownItem [clrDisabled]="!off()" (click)="dialogs.cloneVm.set({ vm: vm(), template: false })">
              <cds-icon shape="clone" size="14"></cds-icon>
              <ng-container i18n="@@ui_274b787e9d6e">Clone to Virtual Machine...</ng-container>
            </button>
            <button clrDropdownItem [clrDisabled]="!off()" (click)="dialogs.cloneVm.set({ vm: vm(), template: true })">
              <cds-icon shape="file-settings" size="14"></cds-icon>
              <ng-container i18n="@@ui_95ed9e7861dd">Clone to Template...</ng-container>
            </button>
            <button clrDropdownItem [clrDisabled]="!off()" (click)="actions.setTemplate(vm(), true)">
              <cds-icon shape="bundle" size="14"></cds-icon>
              <ng-container i18n="@@ui_af3fa48ea21b">Convert to Template</ng-container>
            </button>
          </clr-dropdown-menu>
        </clr-dropdown>
        <clr-dropdown>
          <button type="button" class="btn btn-link btn-sm action" clrDropdownTrigger>
            <cds-icon shape="backup"></cds-icon>
            <ng-container i18n="@@ui_838557924a5c">Backup</ng-container>
            <cds-icon shape="angle" direction="down" size="12"></cds-icon>
          </button>
          <clr-dropdown-menu *clrIfOpen clrPosition="bottom-left">
            <button clrDropdownItem (click)="dialogs.protectVm.set({ vm: vm(), schedule: false })">
              <cds-icon shape="backup" size="14"></cds-icon>
              <ng-container i18n="@@ui_52d4096e72a5">Back Up Now...</ng-container>
            </button>
            <button clrDropdownItem (click)="dialogs.protectVm.set({ vm: vm(), schedule: true })">
              <cds-icon shape="calendar" size="14"></cds-icon>
              <ng-container i18n="@@ui_69a4ac744489">Schedule Backup or Snapshot...</ng-container>
            </button>
          </clr-dropdown-menu>
        </clr-dropdown>
      }

      <button type="button" class="btn btn-link btn-sm action" (click)="dialogs.migrateVm.set(vm())">
        <cds-icon shape="export"></cds-icon>
        <ng-container i18n="@@ui_1c1ed011b575">Migrate...</ng-container>
      </button>
      <button type="button" class="btn btn-link btn-sm action" (click)="dialogs.relocateVm.set(vm())">
        <cds-icon shape="storage"></cds-icon>
        <ng-container i18n="@@ui_22fd52db7aa7">Relocate...</ng-container>
      </button>
      <button type="button" class="btn btn-link btn-sm action" (click)="dialogs.editVm.set(vm())">
        <cds-icon shape="cog"></cds-icon>
        <ng-container i18n="@@ui_c7ba98d09c83">Edit Settings...</ng-container>
      </button>
      <button type="button" class="btn btn-link btn-sm action danger" (click)="actions.deleteVm(vm())">
        <cds-icon shape="trash" status="danger"></cds-icon>
        <ng-container i18n="@@ui_36f5f91a5e91">Delete from Disk</ng-container>
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1 1 auto;
      min-width: 0;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.05rem 0.1rem;
      min-width: 0;
    }
    .quick,
    .action {
      margin: 0;
      white-space: nowrap;
    }
    .quick {
      min-width: 1.2rem;
      padding: 0 0.2rem;
    }
    .action {
      display: inline-flex;
      align-items: center;
      gap: 0.22rem;
      padding: 0 0.28rem;
      font-size: 0.65rem;
      text-transform: none;
      letter-spacing: normal;
    }
    .action.danger {
      color: #c92100;
    }
    .divider {
      width: 1px;
      height: 1.2rem;
      background: #cdd4d9;
      margin: 0 0.25rem;
    }
    .dropdown-item cds-icon,
    [clrDropdownItem] cds-icon {
      margin-right: 0.35rem;
    }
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
