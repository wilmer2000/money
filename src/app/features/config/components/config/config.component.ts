import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ConfigService } from '../../services/config.service';
import { Container } from '../../../../shared/components/container/container.component';

@Component({
  selector: 'app-config',
  imports: [Container],
  templateUrl: './config.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Config {
  private readonly config = inject(ConfigService);

  constructor() {
    void this.config.refreshUsage();
  }

  readonly dbUsage = computed(() => {
    const total = ConfigService.MAX_DB_BYTES;
    const used = this.config.usedBytes();

    return {
      percent: Math.min(100, Math.round((used / total) * 100)),
      used: used,
      total: total,
    };
  });

  usageBar = computed(() => `${this.dbUsage().percent}%`);

  private readonly megabytes = new Intl.NumberFormat('es', {
    maximumFractionDigits: 1,
    style: 'unit',
    unit: 'megabyte',
  });

  usedBytesMessage = computed(() => {
    const usage = this.dbUsage();
    const toMb = (bytes: number) => this.megabytes.format(bytes / 1024 / 1024);

    return `${toMb(usage.used)} de ${toMb(usage.total)}`;
  });

  downloadBackup(): void {
    this.config.createBackupUrl().then(
      (url) => {
        const anchor = document.createElement('a');

        anchor.href = url;
        anchor.download = 'money-backup.sqlite';

        anchor.click();

        URL.revokeObjectURL(url);
      },
      (error: unknown) => {
        console.error(`Descargar copia failed: ${String(error)}`);
      },
    );
  }

  async importBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const buffer = await file.arrayBuffer();

    try {
      await this.config.importBackup(new Uint8Array(buffer));
      location.reload();
    } catch (error) {
      console.error(`Importar backup failed: ${String(error)}`);
    } finally {
      input.value = '';
    }
  }
}
