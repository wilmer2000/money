import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { inject } from '@angular/core';

export const canAccess: CanActivateFn = () =>
  inject(AuthService).logged() ||
  new RedirectCommand(inject(Router).parseUrl('login'), { replaceUrl: true });
