export interface WidgetOptions {
  container: HTMLElement;
  contract: unknown;
  bootstrap?: unknown;
  hydrate?: boolean;
  runtime: unknown;
}

export declare function Widget(options: WidgetOptions): void;
