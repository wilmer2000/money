import { CanDeactivateFn } from '@angular/router';
import { Uploader } from '../components/uploader/uploader.component';

export const canLeaveUpload: CanDeactivateFn<Uploader> = (component) => component.canDeactivate();
