import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { ClarityModule } from '@clr/angular';

import { ActionsService, ApiService, BytesPipe, DialogService, FileInfo, InventoryService, errorMessage } from '../../core';

/** Datastore file browser (the Files tab). */
@Component({
  selector: 'app-datastore-files',
  imports: [ClarityModule, BytesPipe, DatePipe],
  template: `
    <div class="fc-toolbar">
      <button class="btn btn-sm btn-outline" (click)="picker.click()"><ng-container i18n="@@ui_990578cf23b5">Upload Files</ng-container></button>
      <input #picker type="file" hidden (change)="upload(picker)" />
      <button class="btn btn-sm btn-outline" (click)="dialogs.isoDownload.set({ hostId: hostId(), datastore: datastore() })"><ng-container i18n="@@ui_52b81dceccac">Download ISO...</ng-container></button>
      <button
        class="btn btn-sm btn-outline"
        [disabled]="!isVmx(selected())"
        title="Add the virtual machine of the selected .vmx file to the inventory"
        (click)="registerVm()"
      >
        <ng-container i18n="@@ui_5d2d42597c30">Register VM</ng-container>
      </button>
      <button class="btn btn-sm btn-outline" [disabled]="!selected() || selected()?.is_dir" (click)="download()"><ng-container i18n="@@ui_d6eafe823591">Download</ng-container></button>
      <button class="btn btn-sm btn-outline" [disabled]="!selected()" (click)="remove()"><ng-container i18n="@@ui_e2d0a54968ea">Delete</ng-container></button>
      <button class="btn btn-sm btn-link" i18n-title="@@ui_0e9161011702" title="Refresh" (click)="load()"><cds-icon shape="refresh"></cds-icon></button>
    </div>

    <div class="crumbs">
      <cds-icon shape="storage" size="14"></cds-icon>
      <button type="button" class="fc-link" (click)="open('/')">{{ datastore() }}</button>
      @for (c of crumbs(); track c.path) {
        <span>/</span><button type="button" class="fc-link" (click)="open(c.path)">{{ c.name }}</button>
      }
    </div>

    @if (error()) {
      <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
        <clr-alert-item><span class="alert-text">{{ error() }}</span></clr-alert-item>
      </clr-alert>
    }

    <table class="table table-compact">
      <thead>
        <tr>
          <th class="left"><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></th>
          <th class="left"><ng-container i18n="@@ui_1af851907331">Size</ng-container></th>
          <th class="left"><ng-container i18n="@@ui_e8ce5dcaf408">Modified</ng-container></th>
          <th class="left"><ng-container i18n="@@ui_baaddf70fb5d">Type</ng-container></th>
          <th class="left"><ng-container i18n="@@ui_62fa5a5b0d3c">Path</ng-container></th>
        </tr>
      </thead>
      <tbody>
        @if (loading()) {
          <tr>
            <td colspan="5"><clr-spinner clrInline></clr-spinner> <ng-container i18n="@@ui_47d2a515ef2f">Loading...</ng-container></td>
          </tr>
        } @else {
          @for (f of files(); track f.name) {
            <tr [class.active]="selected()?.name === f.name" (click)="selected.set(f)" (dblclick)="f.is_dir && open(fullPath(f))">
              <td class="left">
                <cds-icon [shape]="f.is_dir ? 'folder' : 'file'" size="14"></cds-icon>
                @if (f.is_dir) {
                  <button type="button" class="fc-link" (click)="open(fullPath(f)); $event.stopPropagation()">{{ f.name }}</button>
                } @else {
                  {{ f.name }}
                }
              </td>
              <td class="left">{{ f.is_dir ? '' : (f.size | bytes) }}</td>
              <td class="left">{{ f.mod_time | date: 'MM/dd/yyyy, h:mm:ss a' }}</td>
              <td class="left">{{ f.is_dir ? 'Folder' : 'File' }}</td>
              <td class="left">[{{ datastore() }}] {{ fullPath(f).slice(1) }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="fc-muted"><ng-container i18n="@@ui_3043f9fa4d31">This folder is empty</ng-container></td>
            </tr>
          }
        }
      </tbody>
    </table>
  `,
  styles: `
    .crumbs {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.65rem;
      margin: 0.3rem 0;
    }
    td cds-icon {
      margin-right: 0.2rem;
    }
    .table {
      margin-top: 0;
    }
    tbody tr {
      cursor: default;
    }
    tr.active td {
      background: #d8e3e9;
    }
  `,
})
export class DatastoreFilesComponent {
  private readonly api = inject(ApiService);
  private readonly inventory = inject(InventoryService);
  private readonly actions = inject(ActionsService);
  protected readonly dialogs = inject(DialogService);

  readonly hostId = input.required<string>();
  readonly datastore = input.required<string>();

  protected readonly path = signal('/');
  protected readonly files = signal<FileInfo[]>([]);
  protected readonly selected = signal<FileInfo | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    // A different datastore starts again from its root.
    effect(() => {
      this.hostId();
      this.datastore();
      untracked(() => this.open('/'));
    });
  }

  protected crumbs(): { name: string; path: string }[] {
    let acc = '';
    return this.path()
      .split('/')
      .filter(Boolean)
      .map((name) => ({ name, path: (acc += `/${name}`) }));
  }

  /** The API reports each entry's parent folder in `path`, so the full path is built here. */
  protected fullPath(f: FileInfo): string {
    return `${this.path() === '/' ? '' : this.path()}/${f.name}`;
  }

  protected open(path: string): void {
    this.path.set(path);
    void this.load();
  }

  protected async load(): Promise<void> {
    const hid = this.hostId();
    const ds = this.datastore();
    const path = this.path();
    this.loading.set(true);
    this.selected.set(null);
    try {
      const files = await this.api.files(hid, ds, path);
      if (this.hostId() !== hid || this.datastore() !== ds || this.path() !== path) return;
      this.files.set(files.sort((a, b) => Number(b.is_dir) - Number(a.is_dir) || a.name.localeCompare(b.name)));
      this.error.set('');
    } catch (e) {
      this.files.set([]);
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  protected async upload(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    const target = `${this.path() === '/' ? '' : this.path()}/${file.name}`;
    await this.actions.track('Upload file to datastore', file.name, () => this.api.uploadFile(this.hostId(), this.datastore(), target, file));
    await this.load();
  }

  protected isVmx(f: FileInfo | null): boolean {
    return !!f && !f.is_dir && f.name.toLowerCase().endsWith('.vmx');
  }

  protected async registerVm(): Promise<void> {
    const f = this.selected();
    if (!f || !this.isVmx(f)) return;
    const target = this.fullPath(f).replace(/^\/+/, '');
    await this.actions.track('Register virtual machine', f.name, () => this.api.registerVm(this.hostId(), this.datastore(), target));
    void this.inventory.refresh();
  }

  /** Saves the selected file through the browser. Meant for logs and configuration files: the content is held in memory. */
  protected async download(): Promise<void> {
    const f = this.selected();
    if (!f || f.is_dir) return;
    try {
      const blob = await this.api.downloadFile(this.hostId(), this.datastore(), this.fullPath(f));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  protected async remove(): Promise<void> {
    const f = this.selected();
    if (!f) return;
    const ok = await this.dialogs.confirm({
      title: $localize`:@@ui_a7f54311a3e6:Confirm Delete`,
      message: `Delete "${f.name}" from datastore ${this.datastore()}? This action is irreversible.`,
      okLabel: $localize`:@@ui_e2d0a54968ea:Delete`,
      danger: true,
    });
    if (!ok) return;
    const target = this.fullPath(f);
    await this.actions.track('Delete file', f.name, () => this.api.deleteFile(this.hostId(), this.datastore(), target));
    await this.load();
  }
}
