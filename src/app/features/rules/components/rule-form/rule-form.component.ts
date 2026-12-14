import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { Selector } from '../../../../core/components/form/selector/selector.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';
import { TextArea } from '../../../../core/components/form/text-area/text-area.component';
import { Toggle } from '../../../../core/components/form/toggle/toggle.component';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Rule, RULE_TYPE_OPTIONS, RuleType } from '../../interfaces/rule.interface';
import { RulesService } from '../../services/rules.service';

@Component({
  selector: 'app-rule-form',
  imports: [ReactiveFormsModule, Selector, GridSelect, TextArea, Toggle],
  template: `
    <form class="grid grid-cols-1 gap-4" [formGroup]="form">
      <app-text-area
        id="rule-content"
        label="Contenido"
        placeholder="Si el concepto contiene..."
        formControlName="content"
      />
      <app-grid-select
        id="rule-category"
        label="Categoría"
        placeholder="Sin categoría"
        [options]="categories.options()"
        formControlName="categoryToUse"
      />
      <app-selector id="rule-type" label="Tipo" [options]="typeOptions" formControlName="type" />
      <app-toggle id="rule-active" label="Activa" formControlName="active" />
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
export class RuleForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly rulesService = inject(RulesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  categories = inject(CategoriesService);
  data = input<Rule | null>(null);
  typeOptions = RULE_TYPE_OPTIONS;

  readonly form = this.formBuilder.nonNullable.group({
    content: ['', Validators.required],
    categoryToUse: [''],
    type: this.formBuilder.nonNullable.control<RuleType>('transactions'),
    active: [true],
  });

  constructor() {
    effect(() => {
      const rule = this.data();

      if (rule) {
        this.form.patchValue(rule);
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
        title: 'Regla incompleta',
        subtitle: 'El contenido es obligatorio',
        type: 'warning',
        buttons: { okButton: true, closeButton: true },
        okLabel: 'Volver',
      });
      return;
    }

    const data = this.form.getRawValue();
    const rule = this.data();

    if (rule) {
      this.rulesService.update({ ...rule, ...data });
    } else {
      this.rulesService.create(data);
    }
  }
}
