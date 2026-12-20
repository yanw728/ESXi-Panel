import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClarityModule } from '@clr/angular';

import { ApiError, ApiService, AuthService, errorMessage } from '../../core';

@Component({
  selector: 'app-login-page',
  imports: [ClarityModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <form class="login" (ngSubmit)="submit()">
        <section class="title">
          <h3 class="welcome"><ng-container i18n="@@ui_0e6b8e5c5379">Welcome to</ng-container></h3>
          <ng-container i18n="@@ui_250ef2db3435">Hostwarden</ng-container>
          <h5 class="hint"><ng-container i18n="@@ui_dd9c2b42cd59">Use your Hostwarden credentials to sign in</ng-container></h5>
        </section>
        <div class="login-group">
          <clr-input-container>
            <label class="clr-sr-only"><ng-container i18n="@@ui_e3b89e9d33f8">Username</ng-container></label>
            <input type="text" name="username" clrInput i18n-placeholder="@@ui_e3b89e9d33f8" placeholder="Username" autocomplete="username" [(ngModel)]="username" />
          </clr-input-container>
          <clr-password-container>
            <label class="clr-sr-only"><ng-container i18n="@@ui_e7cf3ef4f17c">Password</ng-container></label>
            <input type="password" name="password" clrPassword i18n-placeholder="@@ui_e7cf3ef4f17c" placeholder="Password" autocomplete="current-password" [(ngModel)]="password" />
          </clr-password-container>
          @if (error()) {
            <div class="error active">{{ error() }}</div>
          }
          <button type="submit" class="btn btn-primary" [disabled]="busy()">@if (busy()) { <span i18n="@@signing">Signing in...</span> } @else { <span i18n="@@login">Login</span> }</button>
          @if (oidcEnabled()) {
            <div class="oidc-divider"><span><ng-container i18n="@@ui_7175517a370b">or</ng-container></span></div>
            <button type="button" class="btn btn-outline" (click)="oidcLogin()">
              <cds-icon shape="shield-check" size="16"></cds-icon>
              <ng-container i18n="@@ui_9a535e236305">Sign in with OIDC</ng-container>
            </button>
          }
        </div>
        <p class="legal"><ng-container i18n="@@ui_c015ea4fa2cc">Hostwarden is an independent open-source project, not affiliated with or endorsed by VMware or Broadcom.</ng-container></p>
      </form>
    </div>
  `,
  styles: `
    .login-wrapper {
      background: linear-gradient(135deg, #12312e 0%, #17494a 45%, #0f766e 100%);
    }
    .legal {
      margin: 1.2rem 0 0;
      color: #8c8c8c;
      font-size: 0.55rem;
      line-height: 0.8rem;
    }
    .oidc-divider {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0.8rem 0 0.5rem;
      color: #ccc;
      font-size: 0.7rem;
    }
    .oidc-divider::before,
    .oidc-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: rgba(255, 255, 255, 0.2);
    }
    .btn-outline {
      width: 100%;
      color: #fff;
      border-color: rgba(255, 255, 255, 0.3);
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
    }
    .btn-outline:hover {
      background: rgba(255, 255, 255, 0.1);
    }
  `,
})
export class LoginPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected username = '';
  protected password = '';
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly oidcEnabled = signal(false);

  constructor() {
    if (this.auth.authenticated()) void this.router.navigate(['/']);
  }

  ngOnInit(): void {
    this.api.oidcConfig().then((cfg) => this.oidcEnabled.set(cfg.enabled)).catch(() => { /* OIDC not configured */ });
  }

  protected oidcLogin(): void {
    window.location.href = new URL('auth/oidc/login', document.baseURI).href;
  }

  protected async submit(): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      await this.api.login(this.username, this.password);
      await this.router.navigate(['/']);
    } catch (e) {
      this.error.set(e instanceof ApiError && e.status === 401 ? $localize`:@@ui_7493b6de8bef:Invalid user name or password` : errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
