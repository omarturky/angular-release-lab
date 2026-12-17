import '@angular/compiler';
import { Component, signal, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { bootstrapApplication } from '@angular/platform-browser';
import { loadUpgrade } from './load-upgrade';

type Slot = 'intake' | 'dispatch' | 'reports';
type Build = { Panel: Type<unknown> };

const load = {
  intake: () => import('intake/Panel'),
  dispatch1: () => import('dispatch1/Panel'),
  dispatch2: loadUpgrade,
  reports: () => import('reports/Panel')
} satisfies Record<string, () => Promise<Build>>;

@Component({
  selector: 'lab-root',
  imports: [NgComponentOutlet],
  template: `
    <header><div><i></i> Release Lab</div><span>Angular / Module Federation</span></header>
    <main>
      <h1>Update one app at a time.</h1>
      <p class="intro">Add a request, change the reporting period, then switch Dispatch. Both choices stay in place.</p>
      <div class="panels">
        @for (slot of slots; track slot) {
          <article [class.featured]="slot === 'dispatch'" [attr.data-app]="slot">
            @if (panels()[slot]; as component) {
              <ng-container *ngComponentOutlet="component" />
            } @else if (errors()[slot]) {
              <h2>{{ slot }} unavailable</h2>
              <p>Refresh the page to retry.</p>
            } @else {
              <p>Loading {{ slot }}…</p>
            }
          </article>
        }
      </div>
      <aside>
        <div aria-live="polite">
          <b>{{ panels().dispatch ? 'Dispatch v' + version() + ' is live' : 'Waiting for Dispatch' }}</b>
          <p>{{ errors().dispatch || message() }}</p>
        </div>
        <button class="switch" (click)="switchVersion()" [disabled]="busy() || !panels().dispatch || !!errors().dispatch">
          {{ busy() ? 'Loading…' : version() === 1 ? 'Load Dispatch v2' : 'Roll back to v1' }}
        </button>
      </aside>
      <footer>Local simulation · Fictional operations data · Changes reset on refresh</footer>
    </main>
  `
})
export class Host {
  readonly slots: Slot[] = ['intake', 'dispatch', 'reports'];
  readonly panels = signal<Partial<Record<Slot, Type<unknown>>>>({});
  readonly errors = signal<Partial<Record<Slot, string>>>({});
  readonly busy = signal(false);
  readonly version = signal(1);
  readonly message = signal('Version 2 adds a filter for urgent work orders.');

  constructor() {
    for (const slot of this.slots) void this.start(slot);
  }

  async start(slot: Slot) {
    await this.mount(slot, slot === 'dispatch' ? load.dispatch1 : load[slot]);
  }

  // Keep the active component until its replacement has actually loaded.
  private async mount(slot: Slot, request: () => Promise<Build>): Promise<boolean> {
    this.errors.update(previous => ({ ...previous, [slot]: undefined }));
    try {
      const { Panel } = await request();
      if (!Panel) throw new Error('Missing panel export');
      this.panels.update(previous => ({ ...previous, [slot]: Panel }));
      return true;
    } catch {
      const error = this.panels()[slot]
        ? 'Update unavailable. The current version is still running. Refresh to retry.'
        : 'Remote unavailable. Refresh to try again.';
      this.errors.update(previous => ({ ...previous, [slot]: error }));
      return false;
    }
  }

  async switchVersion() {
    if (this.busy() || !this.panels().dispatch) return;
    const next = this.version() === 1 ? 2 : 1;
    this.busy.set(true);
    try {
      if (await this.mount('dispatch', next === 2 ? load.dispatch2 : load.dispatch1)) {
        this.version.set(next);
        this.message.set(this.panels().intake && this.panels().reports
          ? 'Intake and Reports kept their state.' : 'Only Dispatch changed.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}

bootstrapApplication(Host);
