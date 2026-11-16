import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { Selector } from '../../../../core/components/form/selector/selector.component';
import { RULE_TYPE_OPTIONS, RuleType } from '../../interfaces/rule.interface';

@Component({
  selector: 'app-run-rule-form',
  imports: [ReactiveFormsModule, Selector],
  template: `
    <form class="flex flex-col gap-4" [formGroup]="form">
      <app-selector id="run-rule-type" label="Tabla" [options]="types" formControlName="type" />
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
export class RunRuleForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<{ apply: (type: RuleType) => void }>();
  types = RULE_TYPE_OPTIONS.filter((option) => option.id !== 'all');

  readonly form = this.formBuilder.nonNullable.group({
    type: this.formBuilder.nonNullable.control<RuleType>('transactions'),
  });

  constructor() {
    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.data()?.apply(this.form.getRawValue().type));
  }
}
