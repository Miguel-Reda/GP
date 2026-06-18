import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class MenuManagementRefreshService {
  readonly revision = signal(0);

  markChanged(): void {
    this.revision.update((revision) => revision + 1);
  }
}
