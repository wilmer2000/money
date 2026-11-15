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
import { IconSelector } from '../../../../core/components/form/icon-selector/icon-selector.component';
import { Category } from '../../interfaces/category.interface';
import { CategoriesService } from '../../services/categories.service';

@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule, IconSelector],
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
      <app-icon-selector formControlName="icon" />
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
