import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  inject,
  Renderer2
} from '@angular/core';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

@Directive({
  selector: '[appTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnDestroy {
  @Input('appTooltip') tooltipText = '';
  @Input() tooltipPosition: TooltipPosition = 'top';

  private el = inject(ElementRef);
  private renderer = inject(Renderer2);
  private tooltipEl: HTMLElement | null = null;

  @HostListener('mouseenter')
  @HostListener('focus')
  show(): void {
    if (!this.tooltipText || this.tooltipEl) return;

    this.createTooltip();
  }

  @HostListener('mouseleave')
  @HostListener('blur')
  @HostListener('keydown.escape')
  hide(): void {
    this.removeTooltip();
  }

  ngOnDestroy(): void {
    this.removeTooltip();
  }

  private createTooltip(): void {
    this.tooltipEl = this.renderer.createElement('div');
    this.renderer.addClass(this.tooltipEl, 'fixed');
    this.renderer.addClass(this.tooltipEl, 'z-50');
    this.renderer.addClass(this.tooltipEl, 'px-2.5');
    this.renderer.addClass(this.tooltipEl, 'py-1');
    this.renderer.addClass(this.tooltipEl, 'text-[11px]');
    this.renderer.addClass(this.tooltipEl, 'font-medium');
    this.renderer.addClass(this.tooltipEl, 'text-qs-ink');
    this.renderer.addClass(this.tooltipEl, 'bg-qs-panel');
    this.renderer.addClass(this.tooltipEl, 'border');
    this.renderer.addClass(this.tooltipEl, 'border-qs-line');
    this.renderer.addClass(this.tooltipEl, 'rounded-lg');
    this.renderer.addClass(this.tooltipEl, 'shadow-xl');
    this.renderer.addClass(this.tooltipEl, 'pointer-events-none');
    this.renderer.addClass(this.tooltipEl, 'whitespace-nowrap');
    this.renderer.addClass(this.tooltipEl, 'animate-qs-slide-down');

    const text = this.renderer.createText(this.tooltipText);
    this.renderer.appendChild(this.tooltipEl, text);
    this.renderer.appendChild(document.body, this.tooltipEl);

    // Set aria-label on host for accessibility
    if (!this.el.nativeElement.getAttribute('aria-label')) {
      this.renderer.setAttribute(this.el.nativeElement, 'aria-label', this.tooltipText);
    }

    this.positionTooltip();
  }

  private positionTooltip(): void {
    if (!this.tooltipEl) return;

    const hostRect = this.el.nativeElement.getBoundingClientRect();
    const tooltipRect = this.tooltipEl.getBoundingClientRect();

    let top = 0;
    let left = 0;
    const offset = 8;

    switch (this.tooltipPosition) {
      case 'bottom':
        top = hostRect.bottom + offset;
        left = hostRect.left + hostRect.width / 2 - tooltipRect.width / 2;
        break;
      case 'left':
        top = hostRect.top + hostRect.height / 2 - tooltipRect.height / 2;
        left = hostRect.left - tooltipRect.width - offset;
        break;
      case 'right':
        top = hostRect.top + hostRect.height / 2 - tooltipRect.height / 2;
        left = hostRect.right + offset;
        break;
      case 'top':
      default:
        top = hostRect.top - tooltipRect.height - offset;
        left = hostRect.left + hostRect.width / 2 - tooltipRect.width / 2;
        break;
    }

    // Clamp to screen bounds
    top = Math.max(8, Math.min(top, window.innerHeight - tooltipRect.height - 8));
    left = Math.max(8, Math.min(left, window.innerWidth - tooltipRect.width - 8));

    this.renderer.setStyle(this.tooltipEl, 'top', `${top}px`);
    this.renderer.setStyle(this.tooltipEl, 'left', `${left}px`);
  }

  private removeTooltip(): void {
    if (this.tooltipEl) {
      this.renderer.removeChild(document.body, this.tooltipEl);
      this.tooltipEl = null;
    }
  }
}
