import { Component, OnInit, ViewChild, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClarityModule, ClrWizard } from '@clr/angular';

import {
  ApiService,
  BytesPipe,
  CloudImageCatalogEntry,
  CloudInitConfig,
  Datastore,
  DialogService,
  FileInfo,
  GuestOs,
  InventoryService,
  IsoService,
  MbPipe,
  Network,
  TaskService,
  errorMessage,
} from '../../core';

type CreationType = 'new' | 'cloud';

/** Folder (on each datastore) holding the cloud image disks VMs are cloned from. */
const CLOUD_IMAGE_FOLDER = 'cloud-images';
const DOWNLOAD_POLL_MS = 5000;

/** Guest OS suggested by the name of a cloud image. */
const GUEST_BY_IMAGE: [RegExp, string][] = [
  [/rocky/i, 'rockylinux_64Guest'],
  [/ubuntu/i, 'ubuntu64Guest'],
  [/debian/i, 'debian12_64Guest'],
  [/fedora/i, 'fedora64Guest'],
  [/alma/i, 'almalinux_64Guest'],
];

/** New Virtual Machine wizard: an empty VM, or one deployed from a cloud image with cloud-init. */
@Component({
  selector: 'app-new-vm-wizard',
  imports: [ClarityModule, FormsModule, BytesPipe, MbPipe],
  template: `
    <clr-wizard #wizard [clrWizardOpen]="true" (clrWizardOpenChange)="close()" clrWizardSize="xl" [clrWizardClosable]="!busy()">
      <clr-wizard-title><ng-container i18n="@@ui_4fa7cbbdf333">New Virtual Machine</ng-container></clr-wizard-title>

      <clr-wizard-button type="cancel"><ng-container i18n="@@ui_19766ed6ccb2">Cancel</ng-container></clr-wizard-button>
      <clr-wizard-button type="previous"><ng-container i18n="@@ui_76900f1bfd16">Back</ng-container></clr-wizard-button>
      <clr-wizard-button type="next"><ng-container i18n="@@ui_1ff57a29d7c9">Next</ng-container></clr-wizard-button>
      <clr-wizard-button type="finish"><ng-container i18n="@@ui_a6c7a84baa67">Finish</ng-container></clr-wizard-button>

      <clr-wizard-page>
        <ng-template clrPageTitle><ng-container i18n="@@ui_a90668dbd91b">Creation type</ng-container></ng-template>
        <p><ng-container i18n="@@ui_af30d4e34760">How would you like to create a virtual machine?</ng-container></p>
        <clr-radio-container>
          <clr-radio-wrapper>
            <input type="radio" clrRadio name="creationType" value="new" [(ngModel)]="creationType" />
            <label><ng-container i18n="@@ui_964489aba53d">Create a new virtual machine</ng-container></label>
          </clr-radio-wrapper>
          <clr-radio-wrapper>
            <input type="radio" clrRadio name="creationType" value="cloud" [(ngModel)]="creationType" />
            <label><ng-container i18n="@@ui_9c901a148693">Deploy from a cloud image</ng-container></label>
          </clr-radio-wrapper>
        </clr-radio-container>
        <p class="fc-muted">
          @if (creationType === 'new') {
            An empty virtual machine: you choose the hardware and install the guest operating system yourself, for example from an ISO image.
          } @else {
            The boot disk is cloned from a ready-made cloud image and the guest is configured on first boot with cloud-init (host name, user, SSH keys, packages).
          }
        </p>
      </clr-wizard-page>

      <clr-wizard-page [clrWizardPageNextDisabled]="!name.trim() || !host()">
        <ng-template clrPageTitle><ng-container i18n="@@ui_88eb9c264dab">Name and host</ng-container></ng-template>
        <form clrForm clrLayout="horizontal">
          <clr-input-container>
            <label><ng-container i18n="@@ui_200643cbec88">Virtual machine name</ng-container></label>
            <input clrInput name="name" [(ngModel)]="name" size="40" placeholder="web-01" />
          </clr-input-container>
        </form>
        <p><ng-container i18n="@@ui_d894de08e653">Choose the host that will run the virtual machine</ng-container></p>
        <table class="table table-compact">
          <thead>
            <tr>
              <th></th>
              <th class="left"><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></th>
              <th class="left"><ng-container i18n="@@ui_a3b50c476732">State</ng-container></th>
              <th class="left"><ng-container i18n="@@ui_dd167905de0d">Version</ng-container></th>
            </tr>
          </thead>
          <tbody>
            @for (h of hosts(); track h.id) {
              <tr (click)="selectHost(h.id)">
                <td><input type="radio" name="host" [checked]="host() === h.id" /></td>
                <td class="left">{{ h.name }}</td>
                <td class="left"><ng-container i18n="@@ui_22965568d22a">Connected</ng-container></td>
                <td class="left">{{ h.status?.product }} {{ h.status?.version }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (loadError()) {
          <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
            <clr-alert-item><span class="alert-text">{{ loadError() }}</span></clr-alert-item>
          </clr-alert>
        }
      </clr-wizard-page>

      <clr-wizard-page [clrWizardPageNextDisabled]="!datastore()">
        <ng-template clrPageTitle><ng-container i18n="@@ui_a69c4dece144">Storage</ng-container></ng-template>
        <p><ng-container i18n="@@ui_d96bf3f2f44b">Choose the datastore that will hold the virtual machine</ng-container></p>
        <table class="table table-compact">
          <thead>
            <tr>
              <th></th>
              <th class="left"><ng-container i18n="@@ui_dcd1d5223f73">Name</ng-container></th>
              <th class="left"><ng-container i18n="@@ui_ae65d096550f">Capacity</ng-container></th>
              <th class="left"><ng-container i18n="@@ui_f411a1fb6275">Free</ng-container></th>
              <th class="left"><ng-container i18n="@@ui_baaddf70fb5d">Type</ng-container></th>
            </tr>
          </thead>
          <tbody>
            @for (d of stores(); track d.name) {
              <tr (click)="selectDatastore(d.name)">
                <td><input type="radio" name="datastore" [checked]="datastore() === d.name" /></td>
                <td class="left">{{ d.name }}</td>
                <td class="left">{{ d.capacity_bytes | bytes }}</td>
                <td class="left">{{ d.free_bytes | bytes }}</td>
                <td class="left">{{ d.type }}</td>
              </tr>
            }
          </tbody>
        </table>
      </clr-wizard-page>

      @if (creationType === 'cloud') {
        <clr-wizard-page [clrWizardPageNextDisabled]="!cloudImage">
          <ng-template clrPageTitle><ng-container i18n="@@ui_7ad65fce77ad">Cloud image</ng-container></ng-template>
          <p>Images available in the {{ imageFolder }} folder of {{ datastore() }}</p>
          <table class="table table-compact">
            <thead>
              <tr>
                <th></th>
                <th class="left"><ng-container i18n="@@ui_1aa4cb0bcca7">Image</ng-container></th>
                <th class="left"><ng-container i18n="@@ui_1af851907331">Size</ng-container></th>
              </tr>
            </thead>
            <tbody>
              @for (img of images(); track img.name) {
                <tr (click)="selectImage(img.name)">
                  <td><input type="radio" name="cloudImage" [checked]="cloudImage === imageFolder + '/' + img.name" /></td>
                  <td class="left">{{ img.name }}</td>
                  <td class="left">{{ img.size | bytes }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3" class="fc-muted"><ng-container i18n="@@ui_7b1020a1711e">No cloud image on this datastore yet: download one below.</ng-container></td>
                </tr>
              }
            </tbody>
          </table>

          <h5>Download a cloud image to {{ datastore() }}</h5>
          <table class="table table-compact">
            <tbody>
              @for (c of catalog(); track c.url) {
                <tr>
                  <td class="left">{{ c.distro }} {{ c.ver }}</td>
                  <td class="left">{{ c.variant }}</td>
                  <td class="left">{{ c.size }}</td>
                  <td>
                    <button type="button" class="btn btn-link btn-sm" [disabled]="downloading().has(c.url)" (click)="downloadImage(c)">
                      {{ downloading().has(c.url) ? 'Downloading...' : 'Download' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <p class="fc-muted">The image is downloaded and converted by the Hostwarden server, then uploaded to the datastore; progress is in Recent Tasks and the list above refreshes when it is done.</p>
        </clr-wizard-page>
      }

      <clr-wizard-page [clrWizardPageNextDisabled]="!guestId">
        <ng-template clrPageTitle><ng-container i18n="@@ui_ec75f2154255">Guest OS</ng-container></ng-template>
        <p>
          {{ creationType === 'cloud' ? 'Confirm the guest OS of the selected image' : 'Choose the guest OS that will be installed on the virtual machine' }}
        </p>
        <form clrForm clrLayout="horizontal">
          <clr-select-container>
            <label><ng-container i18n="@@ui_2002342ecad0">Guest OS Version</ng-container></label>
            <select clrSelect name="guestId" [(ngModel)]="guestId">
              @for (g of guests(); track g.id) {
                <option [value]="g.id">{{ g.name }}</option>
              }
            </select>
          </clr-select-container>
        </form>
      </clr-wizard-page>

      @if (creationType === 'cloud') {
        <clr-wizard-page [clrWizardPageNextDisabled]="!cloudInitValid()">
          <ng-template clrPageTitle><ng-container i18n="@@ui_d7ff6a054ddb">Guest setup</ng-container></ng-template>
          <p><ng-container i18n="@@ui_5b8863e1a8ac">Applied by cloud-init on the first boot</ng-container></p>
          <form clrForm clrLayout="horizontal">
            <clr-input-container>
              <label><ng-container i18n="@@ui_c3538f416aed">Host name</ng-container></label>
              <input clrInput name="ciHostname" [(ngModel)]="ciHostname" [placeholder]="name" />
            </clr-input-container>
            <clr-input-container>
              <label><ng-container i18n="@@ui_b82e11da3bc1">User name</ng-container></label>
              <input clrInput name="ciUser" [(ngModel)]="ciUser" autocomplete="off" />
              <clr-control-helper><ng-container i18n="@@ui_ceeef9de677f">Created with passwordless sudo</ng-container></clr-control-helper>
            </clr-input-container>
            <clr-password-container>
              <label><ng-container i18n="@@ui_e7cf3ef4f17c">Password</ng-container></label>
              <input clrPassword name="ciPassword" [(ngModel)]="ciPassword" autocomplete="new-password" />
              <clr-control-helper><ng-container i18n="@@ui_0e29ffb9295b">Optional when an SSH key is given</ng-container></clr-control-helper>
            </clr-password-container>
            <clr-textarea-container>
              <label><ng-container i18n="@@ui_a59e170c275f">SSH public keys</ng-container></label>
              <textarea clrTextarea name="ciKeys" rows="3" cols="60" placeholder="ssh-ed25519 AAAA... one key per line" [(ngModel)]="ciKeys"></textarea>
            </clr-textarea-container>
            <clr-input-container>
              <label><ng-container i18n="@@ui_40a2085371b8">Packages</ng-container></label>
              <input clrInput name="ciPackages" [(ngModel)]="ciPackages" size="50" placeholder="qemu-guest-agent, vim" />
              <clr-control-helper><ng-container i18n="@@ui_8554b95514df">Comma separated, installed on first boot</ng-container></clr-control-helper>
            </clr-input-container>
            <clr-textarea-container>
              <label><ng-container i18n="@@ui_4575d365f432">Custom user-data</ng-container></label>
              <textarea clrTextarea name="ciUserData" rows="4" cols="60" placeholder="#cloud-config ..." [(ngModel)]="ciUserData"></textarea>
              <clr-control-helper><ng-container i18n="@@ui_29626ef801b2">Optional: when filled in, it replaces all the fields above</ng-container></clr-control-helper>
            </clr-textarea-container>
          </form>
        </clr-wizard-page>
      }

      <clr-wizard-page [clrWizardPageNextDisabled]="!(cpu > 0 && memoryMb > 0 && diskGb > 0)">
        <ng-template clrPageTitle><ng-container i18n="@@ui_7975300f01bc">Hardware</ng-container></ng-template>
        <p><ng-container i18n="@@ui_e0df1a6cbf64">Set the CPU, memory, disks and devices of the virtual machine</ng-container></p>
        <clr-stack-view>
          <clr-stack-block>
            <clr-stack-label>CPU</clr-stack-label>
            <clr-stack-content><input class="clr-input num" type="number" name="cpu" min="1" max="128" [(ngModel)]="cpu" /></clr-stack-content>
          </clr-stack-block>
          <clr-stack-block>
            <clr-stack-label><ng-container i18n="@@ui_c3963aedaac6">Memory</ng-container></clr-stack-label>
            <clr-stack-content>
              <input class="clr-input num" type="number" name="memoryMb" min="64" step="64" [(ngModel)]="memoryMb" /> MB
              <span class="fc-muted">({{ memoryMb | mb }})</span>
            </clr-stack-content>
          </clr-stack-block>
          <clr-stack-block>
            <clr-stack-label><ng-container i18n="@@ui_921a0940a887">Hardware virtualization</ng-container></clr-stack-label>
            <clr-stack-content>
              <label><input type="checkbox" name="nestedHv" [(ngModel)]="nestedHv" /> <ng-container i18n="@@ui_f575a57a64d8">Expose hardware assisted virtualization to the guest OS</ng-container></label>
            </clr-stack-content>
          </clr-stack-block>
          @if (creationType === 'cloud') {
            <clr-stack-block>
              <clr-stack-label><ng-container i18n="@@ui_190525cb9cfa">Hard disk 1</ng-container></clr-stack-label>
              <clr-stack-content>
                <input class="clr-input num" type="number" name="diskGb" min="1" max="65536" [(ngModel)]="diskGb" /> GB
                <span class="fc-muted"><ng-container i18n="@@ui_91feda2dbcd3">Cloned thin from the image and grown to this size (never shrunk)</ng-container></span>
              </clr-stack-content>
            </clr-stack-block>
          } @else {
            <clr-stack-block [clrSbExpandable]="true" [clrSbExpanded]="true">
              <clr-stack-label><ng-container i18n="@@ui_52285c0979b6">New Hard disk</ng-container></clr-stack-label>
              <clr-stack-content><input class="clr-input num" type="number" name="diskGb" min="1" max="65536" [(ngModel)]="diskGb" /> GB</clr-stack-content>
              <clr-stack-block>
                <clr-stack-label><ng-container i18n="@@ui_abd7364f73ea">Disk Provisioning</ng-container></clr-stack-label>
                <clr-stack-content>
                  <div class="clr-select-wrapper">
                    <select class="clr-select" name="thin" [(ngModel)]="thin">
                      <option [ngValue]="true"><ng-container i18n="@@ui_45c90743ab72">Thin Provision</ng-container></option>
                      <option [ngValue]="false"><ng-container i18n="@@ui_1cbbaf96d08d">Thick Provision</ng-container></option>
                    </select>
                  </div>
                </clr-stack-content>
              </clr-stack-block>
            </clr-stack-block>
          }
          <clr-stack-block>
            <clr-stack-label><ng-container i18n="@@ui_99f80a941032">New SCSI controller</ng-container></clr-stack-label>
            <clr-stack-content>
              <div class="clr-select-wrapper">
                <select class="clr-select" name="scsi" [(ngModel)]="scsi">
                  <option value="lsilogic-sas">LSI Logic SAS</option>
                  <option value="pvscsi">VMware Paravirtual</option>
                  <option value="lsilogic">LSI Logic Parallel</option>
                </select>
              </div>
            </clr-stack-content>
          </clr-stack-block>
          <clr-stack-block [clrSbExpandable]="true" [clrSbExpanded]="true">
            <clr-stack-label><ng-container i18n="@@ui_542a6c445b3e">New Network</ng-container></clr-stack-label>
            <clr-stack-content>
              <div class="clr-select-wrapper">
                <select class="clr-select" name="network" [(ngModel)]="network">
                  <option value="">-- None --</option>
                  @for (n of networks(); track n.name) {
                    <option [value]="n.name">{{ n.name }}</option>
                  }
                </select>
              </div>
            </clr-stack-content>
            <clr-stack-block>
              <clr-stack-label><ng-container i18n="@@ui_105bdda4cf87">Adapter Type</ng-container></clr-stack-label>
              <clr-stack-content>
                <div class="clr-select-wrapper">
                  <select class="clr-select" name="adapter" [(ngModel)]="adapter">
                    <option value="vmxnet3">VMXNET 3</option>
                    <option value="e1000e">E1000E</option>
                    <option value="e1000">E1000</option>
                  </select>
                </div>
              </clr-stack-content>
            </clr-stack-block>
          </clr-stack-block>
          @if (creationType === 'new') {
            <clr-stack-block>
              <clr-stack-label><ng-container i18n="@@ui_2259d6e6dfd6">New CD/DVD Drive</ng-container></clr-stack-label>
              <clr-stack-content>
                <div class="clr-select-wrapper">
                  <select class="clr-select" name="iso" [(ngModel)]="iso">
                    <option value=""><ng-container i18n="@@ui_09f8591f47f0">Client Device (no media)</ng-container></option>
                    @for (i of isos(); track i) {
                      <option [value]="i">{{ i }}</option>
                    }
                  </select>
                </div>
                <button type="button" class="btn btn-link btn-sm" (click)="openIsoDownload()"><ng-container i18n="@@ui_52b81dceccac">Download ISO...</ng-container></button>
              </clr-stack-content>
            </clr-stack-block>
          }
        </clr-stack-view>
      </clr-wizard-page>

      <clr-wizard-page [clrWizardPagePreventDefaultNext]="true" (clrWizardPageOnCommit)="create()" [clrWizardPageNextDisabled]="busy()">
        <ng-template clrPageTitle><ng-container i18n="@@ui_32df81f0d270">Review and create</ng-container></ng-template>
        <p>Check the summary, then choose Finish to create the virtual machine.</p>
        @if (createError()) {
          <clr-alert clrAlertType="danger" [clrAlertClosable]="false">
            <clr-alert-item><span class="alert-text">{{ createError() }}</span></clr-alert-item>
          </clr-alert>
        }
        <dl class="fc-props">
          <dt><ng-container i18n="@@ui_200643cbec88">Virtual machine name</ng-container></dt>
          <dd>{{ name }}</dd>
          <dt><ng-container i18n="@@ui_4a823118b9ba">Host</ng-container></dt>
          <dd>{{ inventory.hostName(host()) }}</dd>
          <dt><ng-container i18n="@@ui_37394b767d69">Datastore</ng-container></dt>
          <dd>{{ datastore() }}</dd>
          @if (creationType === 'cloud') {
            <dt><ng-container i18n="@@ui_7ad65fce77ad">Cloud image</ng-container></dt>
            <dd>{{ cloudImage }}</dd>
            <dt><ng-container i18n="@@ui_6d7396d6f039">Guest customization</ng-container></dt>
            <dd>{{ ciUserData.trim() ? 'Custom user-data' : 'Host ' + (ciHostname.trim() || name) + ', user ' + ciUser }}</dd>
          }
          <dt><ng-container i18n="@@ui_011618fc557d">Guest OS name</ng-container></dt>
          <dd>{{ guestName() }}</dd>
          <dt><ng-container i18n="@@ui_c3f194159e0a">CPUs</ng-container></dt>
          <dd>{{ cpu }}</dd>
          <dt><ng-container i18n="@@ui_c3963aedaac6">Memory</ng-container></dt>
          <dd>{{ memoryMb | mb }}</dd>
          <dt><ng-container i18n="@@ui_921a0940a887">Hardware virtualization</ng-container></dt>
          <dd>{{ nestedHv ? 'Exposed to the guest OS' : 'Not exposed' }}</dd>
          <dt><ng-container i18n="@@ui_190525cb9cfa">Hard disk 1</ng-container></dt>
          <dd>{{ diskGb }} GB, {{ creationType === 'cloud' || thin ? 'Thin Provision' : 'Thick Provision' }}</dd>
          <dt><ng-container i18n="@@ui_2ad94a42e0f8">SCSI controller</ng-container></dt>
          <dd>{{ scsi }}</dd>
          <dt><ng-container i18n="@@ui_1744b96470b5">Network</ng-container></dt>
          <dd>{{ network ? network + ' (' + adapter + ')' : 'None' }}</dd>
          @if (creationType === 'new') {
            <dt><ng-container i18n="@@ui_468c8df58b9c">CD/DVD drive 1</ng-container></dt>
            <dd>{{ iso || 'No media' }}</dd>
          }
        </dl>
        <clr-checkbox-wrapper>
          <input type="checkbox" clrCheckbox name="powerOn" [(ngModel)]="powerOn" />
          <label><ng-container i18n="@@ui_5f4a359d4454">Power on the virtual machine after creation</ng-container></label>
        </clr-checkbox-wrapper>
        @if (busy()) {
          <p><clr-spinner clrInline></clr-spinner> <ng-container i18n="@@ui_58bd569874ca">Creating virtual machine...</ng-container></p>
        }
      </clr-wizard-page>
    </clr-wizard>
  `,
  styles: `
    .num {
      width: 5rem;
    }
    tbody tr {
      cursor: pointer;
    }
    .fc-props {
      margin-bottom: 0.8rem;
    }
    h5 {
      margin-top: 0.9rem;
      font-weight: 600;
    }
  `,
})
export class NewVmWizardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly dialogs = inject(DialogService);
  protected readonly inventory = inject(InventoryService);
  private readonly isoService = inject(IsoService);
  private readonly tasks = inject(TaskService);
  private readonly router = inject(Router);

  @ViewChild('wizard') private wizard!: ClrWizard;

  /** Preselected host when the wizard is opened from a host. */
  readonly hostId = input<string>();

  protected readonly imageFolder = CLOUD_IMAGE_FOLDER;
  protected readonly hosts = computed(() => this.inventory.hosts().filter((h) => h.status?.connected));
  protected readonly host = signal('');
  protected readonly datastore = signal('');
  protected readonly stores = signal<Datastore[]>([]);
  protected readonly networks = signal<Network[]>([]);
  protected readonly guests = signal<GuestOs[]>([]);
  protected readonly isos = signal<string[]>([]);
  protected readonly images = signal<FileInfo[]>([]);
  protected readonly catalog = signal<CloudImageCatalogEntry[]>([]);
  protected readonly downloading = signal(new Set<string>());
  protected readonly loadError = signal('');
  protected readonly createError = signal('');
  protected readonly busy = signal(false);

  protected creationType: CreationType = 'new';
  protected name = '';
  protected guestId = '';
  protected cpu = 2;
  protected memoryMb = 4096;
  protected diskGb = 16;
  protected thin = true;
  protected scsi = 'lsilogic-sas';
  protected network = '';
  protected adapter = 'vmxnet3';
  protected iso = '';
  protected powerOn = false;
  protected nestedHv = false;
  // Cloud image deployment
  protected cloudImage = '';
  protected ciHostname = '';
  protected ciUser = 'admin';
  protected ciPassword = '';
  protected ciKeys = '';
  protected ciPackages = '';
  protected ciUserData = '';

  ngOnInit(): void {
    const preset = this.hostId() ?? (this.hosts().length === 1 ? this.hosts()[0].id : '');
    if (preset) void this.selectHost(preset);
    // The catalog only feeds the optional download list.
    void this.api.cloudImageCatalog().then(
      (c) => this.catalog.set(c),
      () => undefined,
    );
  }

  protected guestName(): string {
    return this.guests().find((g) => g.id === this.guestId)?.name ?? this.guestId;
  }

  protected close(): void {
    this.dialogs.newVm.set(null);
  }

  protected openIsoDownload(): void {
    this.dialogs.isoDownload.set({ hostId: this.host(), datastore: this.datastore() });
  }

  /** Loads everything the later pages offer for the chosen host. */
  protected async selectHost(hid: string): Promise<void> {
    this.host.set(hid);
    this.loadError.set('');
    try {
      const [guests, stores, networks] = await Promise.all([this.api.guestOs(hid), this.api.datastores(hid), this.api.networks(hid)]);
      if (this.host() !== hid) return;
      const usable = stores.filter((d) => d.accessible);
      this.guests.set(guests.filter((g) => /64/.test(g.id)).sort((a, b) => a.name.localeCompare(b.name)));
      this.stores.set(usable);
      this.networks.set(networks);
      this.guestId = this.hasGuest('ubuntu64Guest') ? 'ubuntu64Guest' : (this.guests()[0]?.id ?? '');
      this.network = networks.some((n) => n.name === 'VM Network') ? 'VM Network' : '';
      this.iso = '';
      this.selectDatastore(usable[0]?.name ?? '');
      this.isos.set(await this.isoService.list(hid, usable));
    } catch (e) {
      this.loadError.set(errorMessage(e));
    }
  }

  protected selectDatastore(name: string): void {
    this.datastore.set(name);
    this.cloudImage = '';
    void this.loadImages();
  }

  private hasGuest(id: string): boolean {
    return this.guests().some((g) => g.id === id);
  }

  /** Cloud images must be on the datastore the VM is created on (the boot disk is cloned locally). */
  private async loadImages(): Promise<void> {
    const hid = this.host();
    const ds = this.datastore();
    this.images.set([]);
    if (!hid || !ds) return;
    // A datastore without the folder simply has no images.
    const files = await this.api.files(hid, ds, `/${CLOUD_IMAGE_FOLDER}`).catch(() => []);
    if (this.host() !== hid || this.datastore() !== ds) return;
    this.images.set(files.filter((f) => !f.is_dir && /\.vmdk$/i.test(f.name) && !/-flat\.vmdk$/i.test(f.name)));
  }

  protected selectImage(fileName: string): void {
    this.cloudImage = `${CLOUD_IMAGE_FOLDER}/${fileName}`;
    const guess = GUEST_BY_IMAGE.find(([re, id]) => re.test(fileName) && this.hasGuest(id));
    if (guess) this.guestId = guess[1];
  }

  protected downloadImage(entry: CloudImageCatalogEntry): void {
    const hid = this.host();
    const ds = this.datastore();
    const file = (entry.url.split('/').pop() ?? 'image').replace(/\.(qcow2|img)$/i, '') + '.vmdk';
    const target = `${CLOUD_IMAGE_FOLDER}/${file}`;
    this.downloading.update((s) => new Set(s).add(entry.url));
    // The server downloads in the background and completes the task itself; here we only wait to refresh the list.
    this.tasks
      .run(`Download cloud image to ${ds}`, file, () => this.api.downloadCloudImage(hid, ds, entry.url, target))
      .then(async () => {
        for (;;) {
          await new Promise((r) => setTimeout(r, DOWNLOAD_POLL_MS));
          const st = await this.api.downloadIsoStatus(hid, ds, CLOUD_IMAGE_FOLDER, target);
          if (st.status !== 'running') return;
        }
      })
      .catch(() => undefined)
      .finally(() => {
        this.downloading.update((s) => {
          const next = new Set(s);
          next.delete(entry.url);
          return next;
        });
        void this.loadImages();
      });
  }

  protected cloudInitValid(): boolean {
    if (this.ciUserData.trim()) return true;
    return !!this.ciUser.trim() && (!!this.ciPassword || !!this.ciKeys.trim());
  }

  private cloudInit(): CloudInitConfig {
    const hostname = this.ciHostname.trim() || this.name.trim();
    if (this.ciUserData.trim()) return { hostname, user_data: this.ciUserData };
    const keys = this.ciKeys
      .split('\n')
      .map((k) => k.trim())
      .filter(Boolean);
    const packages = this.ciPackages
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    return {
      hostname,
      users: [
        {
          name: this.ciUser.trim(),
          sudo: 'ALL=(ALL) NOPASSWD:ALL',
          shell: '/bin/bash',
          ...(this.ciPassword ? { password: this.ciPassword } : {}),
          ...(keys.length ? { ssh_authorized_keys: keys } : {}),
        },
      ],
      ...(packages.length ? { packages } : {}),
    };
  }

  protected async create(): Promise<void> {
    if (this.busy()) return;
    const hid = this.host();
    const name = this.name.trim();
    const cloud = this.creationType === 'cloud';
    this.createError.set('');
    this.busy.set(true);
    try {
      const vm = await this.tasks.run(cloud ? 'Deploy virtual machine from cloud image' : 'Create virtual machine', name, () =>
        this.api.createVm(hid, {
          name,
          guest_id: this.guestId,
          num_cpus: Number(this.cpu),
          memory_mb: Number(this.memoryMb),
          datastore: this.datastore(),
          disks: [{ size_gb: Number(this.diskGb), thin: cloud || this.thin }],
          network: this.network,
          adapter_type: this.adapter,
          scsi_controller: this.scsi,
          iso_path: cloud ? '' : this.iso,
          nested_hv: this.nestedHv,
          power_on: this.powerOn,
          ...(cloud ? { cloud_image: this.cloudImage, cloud_init: this.cloudInit() } : {}),
        }),
      );
      this.wizard.forceFinish();
      this.close();
      void this.router.navigate(['/vm', hid, vm.id]);
    } catch (e) {
      this.createError.set(errorMessage(e));
    } finally {
      this.busy.set(false);
      void this.inventory.refresh();
    }
  }
}
