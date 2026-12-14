import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Option } from '../../../../shared/constants/option.interface';

@Component({
  selector: 'app-grid-select',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => GridSelect),
      multi: true,
    },
  ],
  templateUrl: './grid-select.component.html',
  styles: `
    :host {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridSelect implements ControlValueAccessor {
  id = input.required<string>();
  label = input('');
  placeholder = input('');
  options = input<Option[]>([]);

  value = signal('');

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly active = signal(0);
  protected readonly disabled = signal(false);

  protected readonly panelId = computed(() => `${this.id()}-panel`);
  protected readonly selected = computed(
    () => this.options().find((option) => option.id === this.value()) ?? null,
  );
  // Placeholder is an optional empty-value cell at the top of the grid.
  protected readonly cells = computed<Option[]>(() => {
    const term = this.query().trim().toLowerCase();
    const options = term
      ? this.options().filter((option) => option.label.toLowerCase().includes(term))
      : this.options();

    return this.placeholder() ? [{ id: '', label: this.placeholder() }, ...options] : options;
  });

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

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

  protected toggle(): void {
    if (this.open()) {
      this.close(true);
    } else {
      this.openPanel();
    }
  }

  protected openPanel(event?: Event): void {
    event?.preventDefault();

    if (this.open() || this.disabled()) {
      return;
    }

    this.query.set('');
    const selected = this.cells().findIndex((option) => option.id === this.value());

    this.open.set(true);
    this.active.set(Math.max(selected, 0));
    afterNextRender(() => this.searchInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected close(refocus = false): void {
    this.open.set(false);
    this.onTouched();

    if (refocus) {
      this.trigger()?.nativeElement.focus();
    }
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    // Skip the placeholder cell so Enter picks the first real match.
    this.active.set(Math.min(this.placeholder() ? 1 : 0, this.cells().length - 1));
  }

  protected choose(option: Option): void {
    this.value.set(option.id);
    this.onChange(option.id);
    this.close(true);
  }

  protected keydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowRight':
        this.setActive(this.active() + 1);
        break;
      case 'ArrowLeft':
        this.setActive(this.active() - 1);
        break;
      case 'ArrowDown':
        this.setActive(this.active() + 4);
        break;
      case 'ArrowUp':
        this.setActive(this.active() - 4);
        break;
      case 'Home':
        this.setActive(0);
        break;
      case 'End':
        this.setActive(this.cells().length - 1);
        break;
      case 'Enter':
        this.selectActive();
        break;
      case 'Escape':
        this.close(true);
        break;
      default:
        return;
    }

    event.preventDefault();
  }

  protected focusOut(event: FocusEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.relatedTarget as Node)) {
      this.close();
    }
  }

  protected optionId(index: number): string {
    return `${this.id()}-option-${index}`;
  }

  protected activeId(): string | null {
    return this.open() && this.cells().length ? this.optionId(this.active()) : null;
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  private selectActive(): void {
    const option = this.cells()[this.active()];

    if (option) {
      this.choose(option);
    }
  }

  private setActive(index: number): void {
    const total = this.cells().length;

    if (!total) {
      return;
    }

    const next = Math.max(0, Math.min(total - 1, index));

    this.active.set(next);
    document.getElementById(this.optionId(next))?.scrollIntoView({ block: 'nearest' });
  }
}
