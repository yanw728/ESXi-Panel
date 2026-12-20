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
      <div class="group power-group">
        <button
          type="button"
          class="btn btn-icon quick"
          i18n-title="@@ui_feff8bf79265"
          title="Power On"
          [disabled]="on() || !!vm().template"
          (click)="actions.vmPower(vm(), 'on')"
        >
          <cds-icon shape="play" solid status="success" size="16"></cds-icon>
        </button>
        <button
          type="button"
          class="btn btn-icon quick"
          i18n-title="@@ui_4948e134182f"
          title="Suspend"
          [disabled]="!on()"
          (click)="actions.vmPower(vm(), 'suspend')"
        >
          <cds-icon shape="pause" solid status="warning" size="16"></cds-icon>
        </button>
        <button
          type="button"
          class="btn btn-icon quick"
          i18n-title="@@ui_2c8d5531091c"
          title="Power Off"
          [disabled]="!on()"
          (click)="actions.vmPower(vm(), 'off')"
        >
          <cds-icon shape="stop" solid status="danger" size="16"></cds-icon>
        </button>
      </div>

      @if (vm().template) {
        <div class="group">
          <button type="button" class="btn action" (click)="dialogs.cloneVm.set({ vm: vm(), template: false })">
            <cds-icon shape="plus" size="16"></cds-icon>
            <ng-container i18n="@@ui_35f9424bf942">New VM from This Template...</ng-container>
          </button>
          <button type="button" class="btn action" (click)="actions.setTemplate(vm(), false)">
            <cds-icon shape="vm" size="16"></cds-icon>
            <ng-container i18n="@@ui_f12edd298eaa">Convert to Virtual Machine</ng-container>
          </button>
        </div>
      }

      <div class="group">
        <button type="button" class="btn action" [disabled]="!on()" (click)="actions.openConsole(vm())">
          <cds-icon shape="display" size="16"></cds-icon>
          <ng-container i18n="@@ui_f4063d1b2a07">Open console</ng-container>
        </button>
        <button type="button" class="btn action" [disabled]="!on()" (click)="actions.openConsoleTab(vm().host_id, vm().id)">
          <cds-icon shape="pop-out" size="16"></cds-icon>
          <ng-container i18n="@@ui_87734809f6e8">Open console in a new tab</ng-container>
        </button>
      </div>

      <div class="group">
        <clr-dropdown>
          <button type="button" class="btn action" clrDropdownTrigger>
            <cds-icon shape="power" size="16"></cds-icon>
            <ng-container i18n="@@ui_848e96567d6b">Power</ng-container>
            <cds-icon class="caret" shape="angle" direction="down" size="12"></cds-icon>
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
          <button type="button" class="btn action" clrDropdownTrigger>
            <cds-icon shape="camera" size="16"></cds-icon>
            <ng-container i18n="@@ui_f187f78e07ef">Snapshots</ng-container>
            <cds-icon class="caret" shape="angle" direction="down" size="12"></cds-icon>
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
            <button type="button" class="btn action" clrDropdownTrigger>
              <cds-icon shape="clone" size="16"></cds-icon>
              <ng-container i18n="@@ui_5779f32fab00">Clone</ng-container>
              <cds-icon class="caret" shape="angle" direction="down" size="12"></cds-icon>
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
            <button type="button" class="btn action" clrDropdownTrigger>
              <cds-icon shape="backup" size="16"></cds-icon>
              <ng-container i18n="@@ui_838557924a5c">Backup</ng-container>
              <cds-icon class="caret" shape="angle" direction="down" size="12"></cds-icon>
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
      </div>

      <div class="group">
        <button type="button" class="btn action" (click)="dialogs.migrateVm.set(vm())">
          <cds-icon shape="export" size="16"></cds-icon>
          <ng-container i18n="@@ui_1c1ed011b575">Migrate...</ng-container>
        </button>
        <button type="button" class="btn action" (click)="dialogs.relocateVm.set(vm())">
          <cds-icon shape="storage" size="16"></cds-icon>
          <ng-container i18n="@@ui_22fd52db7aa7">Relocate...</ng-container>
        </button>
        <button type="button" class="btn action" (click)="dialogs.editVm.set(vm())">
          <cds-icon shape="cog" size="16"></cds-icon>
          <ng-container i18n="@@ui_c7ba98d09c83">Edit Settings...</ng-container>
        </button>
      </div>

      <div class="group danger-group">
        <button type="button" class="btn action danger" (click)="actions.deleteVm(vm())">
          <cds-icon shape="trash" status="danger" size="16"></cds-icon>
          <ng-container i18n="@@ui_36f5f91a5e91">Delete from Disk</ng-container>
        </button>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      min-width: 0;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem 0.45rem;
      min-width: 0;
      max-width: 100%;
      padding: 0.3rem 0.4rem;
      background: #f4f7f8;
      border: 1px solid #e1e7ea;
      border-radius: 6px;
    }
    .group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.15rem;
      min-height: 2rem;
    }
    .group + .group {
      padding-left: 0.45rem;
      border-left: 1px solid #d5dee3;
    }
    @media (max-width: 760px) {
      .toolbar {
        gap: 0.3rem;
      }
      .group + .group {
        padding-left: 0;
        border-left: 0;
      }
    }
    .power-group {
      gap: 0.2rem;
      padding: 0.1rem;
      background: #fff;
      border: 1px solid #d5dee3;
      border-radius: 5px;
    }
    .quick,
    .action {
      margin: 0;
      height: 2rem;
      min-height: 2rem;
      white-space: nowrap;
      text-transform: none;
      letter-spacing: normal;
    }
    .quick {
      width: 2rem;
      min-width: 2rem;
      padding: 0;
      border: 0;
      border-radius: 4px;
      background: transparent;
    }
    .quick:hover:not(:disabled) {
      background: #eef3f5;
    }
    .action {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0 0.55rem;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: #1b4f72;
      font-size: 0.8125rem;
      font-weight: 500;
      line-height: 1;
    }
    .action:hover:not(:disabled) {
      background: #e7eef2;
    }
    .action:disabled {
      color: #9aa7af;
    }
    .action.danger {
      color: #b42318;
    }
    .action.danger:hover:not(:disabled) {
      background: #fdecea;
    }
    .caret {
      margin-left: 0.05rem;
    }
    .dropdown-item,
    [clrDropdownItem] {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.8125rem;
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
