import { Component, signal } from '@angular/core';

@Component({
  selector: 'lab-intake',
  template: `
    <h2>Intake <small>v1</small></h2>
    <strong>{{ count() }} open</strong>
    <p>Requests waiting for triage</p>
    <button (click)="add()">Add request</button>
  `
})
export class Panel {
  readonly count = signal(7);
  add() { this.count.update(n => n + 1); }
}
