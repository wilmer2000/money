import { computed, inject, Injectable, signal } from '@angular/core';
import { StorageService } from './storage.service';

interface AuthState {
  pin: string;
}

const AUTH_KEY = 'app-auth';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly storage = inject(StorageService);
  // The stored PIN is the lock; `logged` is session-only, so opening the app always asks for it.
  private readonly lock = signal<AuthState | null>(this.storage.getItem<AuthState>(AUTH_KEY));
  private readonly state = signal(false);

  readonly logged = computed(() => this.state());

  // First visit: the PIN typed becomes the lock PIN. Later visits: it must match.
  login(pin: string): boolean {
    if (!/^\d{6}$/.test(pin)) {
      return false;
    }

    const lock = this.lock();

    if (!lock) {
      const next = { pin };

      this.storage.setItem(AUTH_KEY, next);
      this.lock.set(next);
    } else if (lock.pin !== pin) {
      return false;
    }

    this.state.set(true);

    return true;
  }

  logout(): void {
    this.state.set(false);
  }
}
