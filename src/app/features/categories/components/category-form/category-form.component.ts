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
import { EMOJI_OPTIONS } from '../../../../shared/constants/emoji-options';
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
      <div class="block">
        <div class="mb-1.5 flex items-center justify-between">
          <span class="label mb-0">Icono</span>
          <span class="text-xl">{{ form.controls.icon.value }}</span>
        </div>
        <input type="hidden" formControlName="icon" />
        <div class="overflow-hidden rounded-md border border-border bg-surface">
          <button
            type="button"
            class="w-full cursor-pointer border-b border-border px-3 py-2 text-left text-xs text-text-secondary hover:bg-surface-muted"
            [class.bg-accent-100]="!form.controls.icon.value"
            (click)="form.controls.icon.setValue('')"
          >
            Sin icono
          </button>
          <div class="max-h-64 overflow-y-auto p-1">
            <div class="grid grid-cols-8 gap-1">
              @for (emoji of emojiOptions; track emoji) {
                <button
                  type="button"
                  class="flex aspect-square cursor-pointer items-center justify-center rounded text-xl hover:bg-surface-muted"
                  [class.bg-accent-100]="form.controls.icon.value === emoji"
                  [class.ring-1]="form.controls.icon.value === emoji"
                  [class.ring-accent-500]="form.controls.icon.value === emoji"
                  [attr.aria-pressed]="form.controls.icon.value === emoji"
                  (click)="form.controls.icon.setValue(emoji)"
                >
                  {{ emoji }}
                </button>
              }
            </div>
          </div>
        </div>
      </div>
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
  readonly emojiOptions = EMOJI_OPTIONS;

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
