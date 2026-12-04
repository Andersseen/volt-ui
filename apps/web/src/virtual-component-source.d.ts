declare module 'virtual:volt-component-sources' {
  export interface ComponentSourceFile {
    /** Where `volt add` writes it, relative to the UI folder. */
    readonly path: string;
    readonly libraryPath: string;
    readonly original: string;
    readonly copy: string;
  }

  export interface ComponentSource {
    readonly name: string;
    /** One implementation, whichever backend is selected. */
    readonly shared: boolean;
    readonly backends: Partial<
      Record<
        'ng-primitives' | 'quartz',
        {
          readonly components: readonly string[];
          readonly packages: readonly string[];
          readonly files: readonly ComponentSourceFile[];
        }
      >
    >;
  }

  const loaders: Readonly<Record<string, () => Promise<{ default: ComponentSource }>>>;
  export default loaders;
}
