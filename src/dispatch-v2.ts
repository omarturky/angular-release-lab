import { Component, signal } from '@angular/core';

@Component({
  selector: 'lab-dispatch',
  template: `
    <h2>Dispatch <small>v2</small></h2>
    <strong>{{ urgent() ? '3 urgent' : '12 assigned' }}</strong>
    <p>{{ urgent() ? 'Due within the next hour' : '3 work orders need priority' }}</p>
    <button (click)="toggle()">{{ urgent() ? 'Show all' : 'Filter urgent' }}</button>
  `
})
export class Panel {
  readonly urgent = signal(false);
  toggle() { this.urgent.update(v => !v); }
}
