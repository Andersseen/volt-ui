import { InjectionToken } from '@angular/core';
import loaders from 'virtual:volt-component-sources';

export type { ComponentSource, ComponentSourceFile } from 'virtual:volt-component-sources';

export const COMPONENT_SOURCES = new InjectionToken('COMPONENT_SOURCES', {
  providedIn: 'root',
  factory: () => loaders,
});
