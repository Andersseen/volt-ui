import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
// The five families the last Recipes compositions needed, from the same `./backend` re-export as the
// rest of the fixture: `@voltui/components`, `@voltui/components/quartz`, or a CLI copy of either.
import {
  VoltCombobox,
  VoltFormField,
  VoltHint,
  VoltLabel,
  VoltNavigationMenu,
  VoltNavigationMenuContent,
  VoltNavigationMenuContentItem,
  VoltNavigationMenuItem,
  VoltNavigationMenuLink,
  VoltNavigationMenuList,
  VoltNavigationMenuTrigger,
  VoltProgress,
  VoltProgressLabel,
  VoltProgressValue,
  VoltSlider,
  VoltTextarea,
} from './backend';

interface Person {
  id: number;
  name: string;
}

@Component({
  selector: 'app-coverage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    VoltCombobox,
    VoltFormField,
    VoltHint,
    VoltLabel,
    VoltNavigationMenu,
    VoltNavigationMenuContent,
    VoltNavigationMenuContentItem,
    VoltNavigationMenuItem,
    VoltNavigationMenuLink,
    VoltNavigationMenuList,
    VoltNavigationMenuTrigger,
    VoltProgress,
    VoltProgressLabel,
    VoltProgressValue,
    VoltSlider,
    VoltTextarea,
  ],
  template: `
    <section aria-label="Coverage" class="flex flex-col gap-4">
      <volt-navigation-menu aria-label="Site">
        <volt-navigation-menu-list>
          <volt-navigation-menu-item>
            <a voltNavigationMenuLink href="#docs" active>Docs</a>
          </volt-navigation-menu-item>
          <volt-navigation-menu-item value="product">
            <volt-navigation-menu-trigger [content]="productPanel"
              >Product</volt-navigation-menu-trigger
            >
            <ng-template #productPanel>
              <volt-navigation-menu-content class="w-48">
                <volt-navigation-menu-content-item>
                  <a href="#analytics">Analytics</a>
                </volt-navigation-menu-content-item>
              </volt-navigation-menu-content>
            </ng-template>
          </volt-navigation-menu-item>
          <volt-navigation-menu-item>
            <a voltNavigationMenuLink href="#pricing">Pricing</a>
          </volt-navigation-menu-item>
        </volt-navigation-menu-list>
      </volt-navigation-menu>

      <volt-progress [value]="upload()">
        <volt-progress-label>Upload</volt-progress-label>
        <volt-progress-value>{{ upload() }}%</volt-progress-value>
      </volt-progress>
      <volt-progress [value]="null" aria-label="Syncing" />
      <button type="button" (click)="upload.set(90)">Advance upload</button>

      <volt-slider [formControl]="volume" ariaLabel="Volume" />
      <output id="volume-value">{{ volume.value }}</output>

      <volt-form-field>
        <volt-label>Message</volt-label>
        <volt-textarea [formControl]="message" placeholder="Write here" />
        <volt-hint>Plain text only.</volt-hint>
      </volt-form-field>
      <output id="message-value">{{ message.value }}</output>

      <volt-combobox
        label="Owner"
        [items]="people"
        [itemLabel]="name"
        [compareWith]="sameId"
        [formControl]="owner"
        (queryChange)="queries.set($event)"
      />
      <output id="owner-value">{{ owner.value?.name ?? 'none' }}</output>
      <output id="owner-query">{{ queries() }}</output>
    </section>
  `,
})
export class CoverageDemo {
  readonly upload = signal(40);
  readonly volume = new FormControl(30, { nonNullable: true });
  readonly message = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly people: Person[] = [
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
    { id: 3, name: 'Carol' },
  ];
  readonly owner = new FormControl<Person | null>({ id: 2, name: 'Bob' });
  readonly queries = signal('');
  readonly name = (item: unknown) => (item as Person).name;
  readonly sameId = (a: unknown, b: unknown) => (a as Person)?.id === (b as Person)?.id;
}
