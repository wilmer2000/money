import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ConfigService } from '../../services/config.service';
import { Container } from '../../../../shared/components/container/container.component';
import { ModalService } from '../../../../core/services/modal.service';
import { SqlService } from '../../../../core/services/sql.service';
import { CategoryForm } from '../../../categories/components/category-form/category-form.component';
import { Category, UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';
import { CategoriesService } from '../../../categories/services/categories.service';
import { TransactionsService } from '../../../transactions/services/transactions.service';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { PaymentService } from '../../../payments/services/payments.service';
import { ChangePin } from '../../../login/components/change-pin/change-pin.component';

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
  private readonly modal = inject(ModalService);
  private readonly sqlite = inject(SqlService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly transactionsService = inject(TransactionsService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly paymentService = inject(PaymentService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categories = this.categoriesService.categories;
  readonly uncategorized = UNCATEGORIZED_ID;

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

  openCategory(category?: Category): void {
    this.modal.open({
      title: category ? 'Editar categoría' : 'Nueva categoría',
      subtitle: category
        ? 'Modificá los datos de la categoría.'
        : 'Completá los datos de la nueva categoría.',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: category ? 'Guardar' : 'Crear',
      component: CategoryForm,
      data: category,
    });
  }

  confirmRemoveCategory(category: Category): void {
    const modalId = this.modal.open({
      title: 'Eliminar categoría',
      subtitle: `"${category.name}" se eliminará y sus transacciones, consumos de tarjeta y pagos pasarán a "Sin categoría".`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Eliminar',
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.categoriesService.remove(category.id);
        this.transactionsService.initLoadData();
        this.creditCardService.initLoadData();
        this.paymentService.initLoadData();
      });
  }

  openChangePin(): void {
    this.modal.open({
      title: 'Cambiar PIN',
      subtitle: 'Primero validamos el PIN actual y después pedimos el nuevo.',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: ChangePin,
    });
  }

  confirmDelete(): void {
    const modalId = this.modal.open({
      title: 'Eliminar cuenta',
      subtitle: 'Se eliminará toda la información de forma permanente y no se podrá recuperar.',
      type: 'error',
      buttons: { okButton: true, closeButton: true },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.sqlite.resetDatabase().then(
          // initLoadData() only runs at startup, so reload to drop stale signals.
          () => location.reload(),
          (error: unknown) => {
            console.error(`Eliminar cuenta failed: ${String(error)}`);
          },
        );
      });
  }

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
