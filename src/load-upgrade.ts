import type { Type } from '@angular/core';

type Build = { Panel: Type<unknown> };
type Container = {
  init(scope: unknown): Promise<void> | void;
  get(name: './Panel'): Promise<() => Build>;
};

declare const __webpack_share_scopes__: { default: unknown };
declare global {
  interface Window { dispatch2?: Container; }
}

// Angular is already running, so its federation share scope is initialized.
// Registering v2 as a static remote would fetch its entry at startup.
async function connect(): Promise<Build> {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './dispatch2/remoteEntry.js';
    const timer = setTimeout(() => {
      script.remove();
      reject(new Error('Dispatch v2 timed out'));
    }, 10000);
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = () => { clearTimeout(timer); reject(new Error('Dispatch v2 unavailable')); };
    document.head.append(script);
  });
  const container = window.dispatch2;
  if (!container) throw new Error('Missing Dispatch v2 container');
  await container.init(__webpack_share_scopes__.default);
  const factory = await container.get('./Panel');
  return factory();
}

let upgrade: Promise<Build> | undefined;
export function loadUpgrade(): Promise<Build> {
  return upgrade ??= connect();
}
