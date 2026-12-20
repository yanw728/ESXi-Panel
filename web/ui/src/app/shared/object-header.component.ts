import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Host, PowerPipe, Vm } from '../core';
import { ObjectIconComponent } from './object-icon.component';

export interface ObjectTab {
  id: string;
  label: string;
}

/** Header of an inventory object: icon, name, actions and the tab bar. */
@Component({
  selector: 'app-object-header',
  imports: [RouterLink, RouterLinkActive, ObjectIconComponent, PowerPipe],
  template: `
    <div class="head" [class.split]="splitActions()">
      <div class="title-row">
        <app-object-icon [shape]="icon()" size="28" [vm]="vm()" [host]="host()" />
        <span class="name" [title]="title()">{{ title() }}</span>
        @if (vm(); as v) {
          <span class="state" [class.on]="v.power_state === 'poweredOn'" [class.suspended]="v.power_state === 'suspended'">
            {{ v.power_state | power }}
          </span>
        }
      </div>
      <div class="actions-row">
        <ng-content />
      </div>
    </div>
    <ul class="nav" role="tablist">
      @for (tab of tabs(); track tab.id) {
        <li role="presentation" class="nav-item">
          <a class="btn btn-link nav-link" role="tab" [routerLink]="base().concat(tab.id)" routerLinkActive="active">{{ tab.label }}</a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      flex: 0 0 auto;
      background: #fff;
      padding: 0.75rem 1rem 0;
      border-bottom: 1px solid #e4e9ec;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      min-width: 0;
    }
    .head.split {
      flex-direction: column;
      align-items: stretch;
      gap: 0.45rem;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      min-width: 0;
      min-height: 2rem;
    }
    .name {
      font-size: 1.15rem;
      font-weight: 600;
      line-height: 1.3;
      color: #1b2a32;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: min(28rem, 100%);
    }
    .state {
      flex: 0 0 auto;
      padding: 0.1rem 0.45rem;
      border-radius: 999px;
      background: #eef2f4;
      color: #4a5b66;
      font-size: 0.75rem;
      line-height: 1.3;
    }
    .state.on {
      background: #e7f4dc;
      color: #2f6b12;
    }
    .state.suspended {
      background: #fff4d6;
      color: #8a5a00;
    }
    .actions-row {
      display: flex;
      align-items: center;
      min-width: 0;
      min-height: 2rem;
    }
    .actions-row:not(:has(*)) {
      display: none;
    }
    .head:not(.split) .actions-row {
      margin-left: 0.15rem;
    }
    .nav {
      display: flex;
      flex-wrap: nowrap;
      margin: 0.15rem 0 0;
      height: 2rem;
      overflow-x: auto;
    }
    .nav .nav-link {
      font-size: 0.8125rem;
      font-weight: 500;
      text-transform: none;
      letter-spacing: normal;
      line-height: 2rem;
      padding: 0 0.7rem;
      white-space: nowrap;
    }
    @media (max-width: 760px) {
      .nav {
        flex-wrap: wrap;
        height: auto;
        overflow: visible;
      }
    }
  `,
})
export class ObjectHeaderComponent {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly base = input.required<string[]>();
  readonly tabs = input.required<ObjectTab[]>();
  readonly vm = input<Vm>();
  readonly host = input<Host>();
  readonly splitActions = input(false);
}
