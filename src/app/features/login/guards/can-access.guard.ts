import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { inject, isDevMode } from '@angular/core';

export const canAccess: CanActivateFn = () =>
  isDevMode() ||
  inject(AuthService).logged() ||
  new RedirectCommand(inject(Router).parseUrl('login'), { replaceUrl: true });
