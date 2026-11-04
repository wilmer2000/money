import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { DEFAULT_CATEGORIES } from '../../../../shared/constants/default-categories';
import { Category } from '../../interfaces/category.interface';
import { CategoriesService } from '../../services/categories.service';

@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 gap-4" [formGroup]="form">
      <label class="block">
        <span class="label">Nombre</span>
        <input type="text" formControlName="name" placeholder="Vivienda" class="input" />
      </label>
      <label class="block">
        <span class="label">Descripción</span>
        <input
          type="text"
          formControlName="description"
          placeholder="Alquiler y gastos"
          class="input"
        />
      </label>
      <label class="block">
        <span class="label">Icono</span>
        <select formControlName="icon" class="select">
          <option value="">Sin icono</option>
          @for (option of icons(); track option.icon) {
            <option [value]="option.icon">{{ option.icon }} {{ option.label }}</option>
          }
        </select>
      </label>
    </form>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<Category | null>(null);
  isEditing = computed(() => this.data() !== null);
  icons = computed(() => {
    const options = new Map(DEFAULT_CATEGORIES.map((category) => [category.icon, category.name]));
    const current = this.data()?.icon;
    const entries = [...options].map(([icon, label]) => ({ icon, label }));

    return current && !options.has(current)
      ? [{ icon: current, label: current }, ...entries]
      : entries;
  });

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    icon: [''],
  });

  constructor() {
    effect(() => {
      const category = this.data();

      if (category) {
        this.form.patchValue(category);
      }
    });

    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.save());
  }

  private save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalService.open({
        title: this.isEditing() ? 'Editar categoría' : 'Nueva categoría',
        subtitle: 'El nombre es obligatorio',
        type: 'warning',
        buttons: { okButton: true, closeButton: true },
        okLabel: 'Volver',
      });
      return;
    }

    const data = this.form.getRawValue();
    const category = this.data();

    if (category) {
      this.categoriesService.update({ ...category, ...data });
    } else {
      this.categoriesService.create(data);
    }
  }
}
