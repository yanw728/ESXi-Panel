import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ClarityModule } from '@clr/angular';

import { ApiService, OIDCConfig, Role, errorMessage } from '../../core';

@Component({
  selector: 'app-auth-page',
  imports: [ClarityModule, FormsModule],
  template: `
    <div class="fc-page">
      <div class="fc-page-body">
        <h2><ng-container i18n="@@ui_66880d2d8216">Authentication</ng-container></h2>

        <!-- OIDC Configuration -->
        <div class="card">
          <div class="card-header"><ng-container i18n="@@ui_9bba8e4a1a0e">OIDC Provider</ng-container></div>
          <div class="card-block">
            @if (oidcError()) {
              <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
                <clr-alert-item><span class="alert-text">{{ oidcError() }}</span></clr-alert-item>
              </clr-alert>
            }
            @if (oidcLoaded()) {
              <form (ngSubmit)="saveOIDC()">
                <clr-toggle-container>
                  <clr-toggle-wrapper>
                    <input type="checkbox" clrToggle name="enabled" [(ngModel)]="cfg.enabled" />
                    <label><ng-container i18n="@@ui_62d181014970">Enable OIDC authentication</ng-container></label>
                  </clr-toggle-wrapper>
                </clr-toggle-container>

                <clr-input-container>
                  <label><ng-container i18n="@@ui_4d03ba8a838f">Issuer URL</ng-container></label>
                  <input type="text" clrInput name="issuer" [(ngModel)]="cfg.issuer"
                    placeholder="http://192.168.251.20:30081/realms/hostwarden" />
                </clr-input-container>

                <clr-input-container>
                  <label><ng-container i18n="@@ui_8726db013948">Client ID</ng-container></label>
                  <input type="text" clrInput name="client_id" [(ngModel)]="cfg.client_id" />
                </clr-input-container>

                <clr-input-container>
                  <label><ng-container i18n="@@ui_ae21cf6d24b8">Client Secret</ng-container></label>
                  <input type="password" clrInput name="client_secret" [(ngModel)]="cfg.client_secret"
                    [placeholder]="hasSecret ? '(unchanged)' : 'enter the client secret'" />
                </clr-input-container>

                <clr-input-container>
                  <label><ng-container i18n="@@ui_da27fec51dc2">Scopes (space-separated)</ng-container></label>
                  <input type="text" clrInput name="scopes" [ngModel]="scopesStr()" (ngModelChange)="cfg.scopes = $event.split(' ').filter(s => s)" />
                </clr-input-container>

                <clr-input-container>
                  <label><ng-container i18n="@@ui_e24b406a7b43">Groups claim name</ng-container></label>
                  <input type="text" clrInput name="claim_name" [(ngModel)]="cfg.claim_name"
                    placeholder="groups" />
                </clr-input-container>

                <h6><ng-container i18n="@@ui_faa9d659cbdd">Group → Role Mapping</ng-container></h6>
                <p class="fc-muted">Map Keycloak groups to Hostwarden roles. Users in a group get the permissions of the mapped role.</p>
                @for (item of groupMappings(); track $index) {
                  <div class="mapping-row">
                    <input type="text" class="clr-input" [ngModel]="item.group" (ngModelChange)="updateGroup($index, $event, item.role)"
                      placeholder="Keycloak group name" />
                    <select class="clr-select" [ngModel]="item.role" (ngModelChange)="updateGroup($index, item.group, $event)">
                      @for (r of roles(); track r.id) {
                        <option [value]="r.id">{{ r.name }}</option>
                      }
                    </select>
                    <button type="button" class="btn btn-sm btn-icon" (click)="removeGroup($index)">
                      <cds-icon shape="times" size="16"></cds-icon>
                    </button>
                  </div>
                }
                <button type="button" class="btn btn-sm btn-link" (click)="addGroup()">+ Add mapping</button>

                <clr-select-container>
                  <label><ng-container i18n="@@ui_2d5861cb72a3">Default role for OIDC users</ng-container></label>
                  <select clrSelect name="default_role" [(ngModel)]="cfg.default_role">
                    <option value="">(none — deny unmapped)</option>
                    @for (r of roles(); track r.id) {
                      <option [value]="r.id">{{ r.name }}</option>
                    }
                  </select>
                </clr-select-container>

                <div class="fc-toolbar">
                  <button type="submit" class="btn btn-primary" [disabled]="oidcSaving()">{{ oidcSaving() ? 'Saving...' : 'Save OIDC Configuration' }}</button>
                </div>
              </form>
            } @else {
              <clr-spinner clrMedium></clr-spinner>
            }
          </div>
        </div>

        <!-- Role Definitions -->
        <div class="card">
          <div class="card-header"><ng-container i18n="@@ui_1fa0387819c5">Roles &amp; Permissions</ng-container></div>
          <div class="card-block">
            @if (roleError()) {
              <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
                <clr-alert-item><span class="alert-text">{{ roleError() }}</span></clr-alert-item>
              </clr-alert>
            }
            <table class="table">
              <thead>
                <tr>
                  <th class="left"><ng-container i18n="@@ui_14736a2eb9f4">Role</ng-container></th>
                  <th class="left"><ng-container i18n="@@ui_526e0087cc3f">Description</ng-container></th>
                  <th class="center"><ng-container i18n="@@ui_ad72518f321b">VMs</ng-container></th>
                  <th class="center"><ng-container i18n="@@ui_bba9af131107">Hosts</ng-container></th>
                  <th class="center"><ng-container i18n="@@ui_a69c4dece144">Storage</ng-container></th>
                  <th class="center"><ng-container i18n="@@ui_6b0cc904d081">Users</ng-container></th>
                  <th class="center"><ng-container i18n="@@ui_29a40861bafe">Console</ng-container></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (r of roles(); track r.id) {
                  <tr>
                    <td class="left">
                      {{ r.name }}
                      @if (r.builtin) { <span class="label label-info"><ng-container i18n="@@ui_5c73a5c73dc1">built-in</ng-container></span> }
                    </td>
                    <td class="left">{{ r.description || '--' }}</td>
                    <td class="center"><cds-icon [shape]="r.manage_vms ? 'check' : 'times'" [status]="r.manage_vms ? 'success' : ''" size="16"></cds-icon></td>
                    <td class="center"><cds-icon [shape]="r.manage_hosts ? 'check' : 'times'" [status]="r.manage_hosts ? 'success' : ''" size="16"></cds-icon></td>
                    <td class="center"><cds-icon [shape]="r.manage_storage ? 'check' : 'times'" [status]="r.manage_storage ? 'success' : ''" size="16"></cds-icon></td>
                    <td class="center"><cds-icon [shape]="r.manage_users ? 'check' : 'times'" [status]="r.manage_users ? 'success' : ''" size="16"></cds-icon></td>
                    <td class="center"><cds-icon [shape]="r.console_access ? 'check' : 'times'" [status]="r.console_access ? 'success' : ''" size="16"></cds-icon></td>
                    <td>
                      <button type="button" class="btn btn-sm btn-link" (click)="editRole(r)"><ng-container i18n="@@ui_464c4ffd019e">Edit</ng-container></button>
                      @if (!r.builtin) {
                        <button type="button" class="btn btn-sm btn-link" (click)="deleteRole(r)"><ng-container i18n="@@ui_e2d0a54968ea">Delete</ng-container></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            <button type="button" class="btn btn-sm btn-link" (click)="newRole()">+ New role</button>
          </div>
        </div>

        <!-- Role editor modal -->
        @if (editing()) {
          <clr-modal [clrModalOpen]="true" [clrModalClosable]="false">
            <h3 class="modal-title">{{ editing()!.id ? 'Edit Role' : 'New Role' }}</h3>
            <div class="modal-body">
              <clr-input-container>
                <label><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></label>
                <input type="text" clrInput [(ngModel)]="editing()!.name" />
              </clr-input-container>
              <clr-textarea-container>
                <label><ng-container i18n="@@ui_526e0087cc3f">Description</ng-container></label>
                <textarea clrTextarea [(ngModel)]="editing()!.description"></textarea>
              </clr-textarea-container>
              <h6><ng-container i18n="@@ui_abccc78cc93c">Permissions</ng-container></h6>
              <clr-checkbox-container>
                <clr-checkbox-wrapper>
                  <input type="checkbox" clrCheckbox [(ngModel)]="editing()!.manage_vms" />
                  <label>Manage virtual machines (create, edit, power, clone, migrate, snapshots, backups)</label>
                </clr-checkbox-wrapper>
                <clr-checkbox-wrapper>
                  <input type="checkbox" clrCheckbox [(ngModel)]="editing()!.manage_hosts" />
                  <label>Manage hosts (configuration, services, network, power, maintenance)</label>
                </clr-checkbox-wrapper>
                <clr-checkbox-wrapper>
                  <input type="checkbox" clrCheckbox [(ngModel)]="editing()!.manage_storage" />
                  <label><ng-container i18n="@@ui_334fc9621bc1">Manage storage (upload, delete, ISO and cloud image downloads)</ng-container></label>
                </clr-checkbox-wrapper>
                <clr-checkbox-wrapper>
                  <input type="checkbox" clrCheckbox [(ngModel)]="editing()!.manage_users" />
                  <label><ng-container i18n="@@ui_ffa23cc3c640">Manage users, roles and OIDC configuration</ng-container></label>
                </clr-checkbox-wrapper>
                <clr-checkbox-wrapper>
                  <input type="checkbox" clrCheckbox [(ngModel)]="editing()!.console_access" />
                  <label><ng-container i18n="@@ui_6f6e1adff294">VM console access (keyboard and mouse)</ng-container></label>
                </clr-checkbox-wrapper>
              </clr-checkbox-container>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" (click)="editing.set(null)"><ng-container i18n="@@ui_19766ed6ccb2">Cancel</ng-container></button>
              <button type="button" class="btn btn-primary" (click)="saveRole()"><ng-container i18n="@@ui_1509f561f241">Save</ng-container></button>
            </div>
          </clr-modal>
        }
      </div>
    </div>
  `,
  styles: [`
    .fc-page { display: flex; flex-direction: column; height: 100%; }
    .fc-page-body { flex: 1 1 auto; overflow: auto; padding: 0.6rem 0.9rem 0.9rem; display: flex; flex-direction: column; gap: 0.6rem; }
    h2 { margin: 0 0 0.3rem; font-size: 1rem; font-weight: 400; }
    h6 { margin: 0.8rem 0 0.3rem; }
    .card { margin: 0; }
    .table { font-size: 0.65rem; }
    .center { text-align: center; }
    .mapping-row { display: flex; gap: 0.4rem; align-items: center; margin-bottom: 0.3rem; }
    .mapping-row input { flex: 1; }
    .mapping-row select { width: 10rem; }
    .fc-toolbar { margin-top: 0.6rem; }
    .fc-muted { color: #6c6c6c; font-size: 0.65rem; }
  `],
})
export class AuthPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly roles = signal<Role[]>([]);
  protected readonly oidcLoaded = signal(false);
  protected readonly oidcSaving = signal(false);
  protected readonly oidcError = signal('');
  protected readonly roleError = signal('');
  protected readonly editing = signal<Role | null>(null);
  protected hasSecret = false;

  protected cfg: OIDCConfig = { enabled: false, issuer: '', client_id: '', client_secret: '', scopes: ['openid', 'profile', 'email'], claim_name: 'groups', group_roles: {}, default_role: '' };
  private groupList: { group: string; role: string }[] = [];

  protected groupMappings = signal<{ group: string; role: string }[]>([]);
  protected scopesStr = signal('openid profile email');

  ngOnInit(): void {
    void this.loadRoles();
    void this.loadOIDC();
  }

  private async loadRoles(): Promise<void> {
    try {
      const r = await this.api.roles();
      this.roles.set(r);
    } catch (e) {
      this.roleError.set(errorMessage(e));
    }
  }

  private async loadOIDC(): Promise<void> {
    try {
      const cfg = await this.api.oidcConfig();
      this.cfg = { ...cfg, client_secret: '' };
      this.hasSecret = !!cfg.client_secret || cfg.client_secret === '';
      this.scopesStr.set((cfg.scopes ?? ['openid', 'profile', 'email']).join(' '));
      this.groupList = Object.entries(cfg.group_roles ?? {}).map(([group, role]) => ({ group, role }));
      this.groupMappings.set(this.groupList);
      this.oidcLoaded.set(true);
    } catch (e) {
      this.oidcError.set(errorMessage(e));
      this.oidcLoaded.set(true);
    }
  }

  protected addGroup(): void {
    this.groupList = [...this.groupList, { group: '', role: this.roles()[0]?.id ?? '' }];
    this.groupMappings.set(this.groupList);
  }

  protected removeGroup(i: number): void {
    this.groupList = this.groupList.filter((_, idx) => idx !== i);
    this.groupMappings.set(this.groupList);
  }

  protected updateGroup(i: number, group: string, role: string): void {
    this.groupList[i] = { group, role };
    this.groupMappings.set([...this.groupList]);
  }

  protected async saveOIDC(): Promise<void> {
    this.oidcError.set('');
    this.oidcSaving.set(true);
    try {
      this.cfg.group_roles = {};
      for (const m of this.groupList) {
        if (m.group) this.cfg.group_roles[m.group] = m.role;
      }
      const saved = await this.api.updateOIDCConfig(this.cfg);
      this.cfg = { ...saved, client_secret: '' };
      this.hasSecret = true;
    } catch (e) {
      this.oidcError.set(errorMessage(e));
    } finally {
      this.oidcSaving.set(false);
    }
  }

  protected newRole(): void {
    this.editing.set({ id: '', name: '', description: '', manage_vms: false, manage_hosts: false, manage_storage: false, manage_users: false, console_access: false });
  }

  protected editRole(r: Role): void {
    this.editing.set({ ...r });
  }

  protected async saveRole(): Promise<void> {
    const r = this.editing();
    if (!r || !r.name) return;
    try {
      if (r.id) {
        await this.api.updateRole(r.id, r);
      } else {
        await this.api.createRole(r);
      }
      this.editing.set(null);
      await this.loadRoles();
    } catch (e) {
      this.roleError.set(errorMessage(e));
    }
  }

  protected async deleteRole(r: Role): Promise<void> {
    if (!confirm(`Delete role "${r.name}"? Users assigned to it will lose access.`)) return;
    try {
      await this.api.deleteRole(r.id);
      await this.loadRoles();
    } catch (e) {
      this.roleError.set(errorMessage(e));
    }
  }
}
