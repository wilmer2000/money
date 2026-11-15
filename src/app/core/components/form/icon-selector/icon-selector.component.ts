import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { EMOJI_OPTIONS } from '../../../../shared/constants/emoji-options';

@Component({
  selector: 'app-icon-selector',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => IconSelector),
      multi: true,
    },
  ],
  template: `
    <div class="block">
      <div class="mb-1.5 flex items-center justify-between">
        <span class="label mb-0">Icono</span>
        <span class="text-xl">{{ value() }}</span>
      </div>
      <div class="overflow-hidden rounded-md border border-border bg-surface">
        <button
          type="button"
          class="w-full cursor-pointer border-b border-border px-3 py-2 text-left text-xs text-text-secondary hover:bg-surface-muted"
          [class.bg-accent-100]="!value()"
          [disabled]="disabled()"
          (click)="select('')"
        >
          Sin icono
        </button>
        <div class="max-h-64 overflow-y-auto p-1">
          <div class="grid grid-cols-8 gap-1">
            @for (emoji of emojiOptions; track emoji) {
              <button
                type="button"
                class="flex aspect-square cursor-pointer items-center justify-center rounded text-xl hover:bg-surface-muted"
                [class.bg-accent-100]="value() === emoji"
                [class.ring-1]="value() === emoji"
                [class.ring-accent-500]="value() === emoji"
                [attr.aria-pressed]="value() === emoji"
                [disabled]="disabled()"
                (click)="select(emoji)"
              >
                {{ emoji }}
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconSelector implements ControlValueAccessor {
  readonly emojiOptions = EMOJI_OPTIONS;
  value = signal('');

  protected readonly disabled = signal(false);
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  select(icon: string): void {
    this.value.set(icon);
    this.onChange(icon);
    this.onTouched();
  }
}
