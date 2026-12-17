import { Component, signal } from '@angular/core';

@Component({
  selector: 'lab-reports',
  template: `
    <h2>Reports <small>v1</small></h2>
    <strong>{{ weekly() ? '94%' : '88%' }} on time</strong>
    <p>{{ weekly() ? 'This week' : 'This month' }} · Sample data</p>
    <button (click)="toggle()">Show {{ weekly() ? 'month' : 'week' }}</button>
  `
})
export class Panel {
  readonly weekly = signal(true);
  toggle() { this.weekly.update(v => !v); }
}
