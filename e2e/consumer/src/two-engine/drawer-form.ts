import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * A long bilingual settings form inside a Drawer, one template compiled against each engine
 * (VOLT-AUD-001, `e2e/contracts/two-engine-drawer-reflow.spec.ts`).
 *
 * `#<engine>/drawer-form?side=left|right|top|bottom` picks the edge; `&oversized` adds a child
 * with a fixed 420 px width, the negative control the geometry assertions must still catch;
 * `&track=auto` restores the original plain `grid` (the audited layout) for the causal check.
 *
 * The form is a single-column grid whose track is `minmax(0, 1fr)`: a plain `grid` sizes its
 * implicit `auto` track to the widest min-content contribution, and a native `<input>` or
 * `<textarea>` contributes its intrinsic width (the `size`/`cols` default), so with wider glyph
 * metrics the track grows past the panel. That is the consumer layout pattern this fixture
 * documents; the Drawer itself scrolls vertically when the form is taller than the panel.
 */
const TEMPLATE = `
  <section class="grid gap-4">
    <button voltButton id="open-drawer" [voltDrawer]="drawer">Відкрити розширені налаштування</button>
    <output data-testid="submitted">{{ submitted() }}</output>
  </section>

  <ng-template #drawer let-close="close">
    <div voltDrawerOverlay></div>
    <div voltDrawerContent [side]="side" data-region="drawer">
      <div class="flex items-start justify-between gap-2 p-4">
        <h2 voltDrawerTitle>Розширені налаштування робочого простору</h2>
        <volt-drawer-close label="Закрити панель" />
      </div>
      <form
        [class]="autoTrack ? 'grid gap-4 p-4' : 'grid grid-cols-[minmax(0,1fr)] gap-4 p-4'"
        data-region="form"
        (submit)="$event.preventDefault(); submitted.set(email.value)"
      >
        <volt-form-field>
          <volt-label>Dirección de correo electrónico para las notificaciones de facturación</volt-label>
          <volt-input [formControl]="email" type="email" autocomplete="email" />
          <volt-hint>Enviaremos aquí las facturas, los recibos y los avisos de renovación automática.</volt-hint>
          <volt-error>Escribe una dirección de correo electrónico válida, por ejemplo nombre&#64;empresa.es.</volt-error>
        </volt-form-field>
        <volt-form-field>
          <volt-label>Опис робочого простору для нових учасників команди</volt-label>
          <volt-textarea [formControl]="about" [rows]="3" />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Zona horaria predeterminada del espacio de trabajo</volt-label>
          <volt-select [formControl]="zone" placeholder="Selecciona una zona horaria">
            <volt-select-content>
              <volt-select-item value="madrid">Europa/Madrid (hora central europea)</volt-select-item>
              <volt-select-item value="kyiv">Європа/Київ (східноєвропейський час)</volt-select-item>
            </volt-select-content>
          </volt-select>
        </volt-form-field>
        <volt-combobox
          label="País de facturación"
          toggleLabel="Mostrar países"
          placeholder="Escribe para buscar un país"
          emptyText="No hay ningún país que coincida."
          [items]="countries"
        />
        @if (oversized) {
          <div data-testid="oversized" class="h-control-md rounded-md border border-border" style="width: 420px">
            <button voltButton type="button" variant="outline">Control deliberadamente desbordado</button>
          </div>
        }
        <div class="flex flex-wrap justify-end gap-2">
          <button voltButton type="button" variant="outline" (click)="close()">Cancelar</button>
          <button voltButton type="submit">Guardar y continuar con la configuración</button>
        </div>
      </form>
    </div>
  </ng-template>
`;

const params = new URLSearchParams(location.hash.split('?')[1] ?? '');

function fixture(selector: string, entry: typeof primitives | typeof quartz): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      ReactiveFormsModule,
      entry.VoltNativeButton,
      entry.VoltDrawer,
      entry.VoltDrawerContent,
      entry.VoltDrawerOverlay,
      entry.VoltDrawerTitle,
      entry.VoltDrawerClose,
      entry.VoltFormField,
      entry.VoltLabel,
      entry.VoltInput,
      entry.VoltTextarea,
      entry.VoltHint,
      entry.VoltError,
      entry.VoltSelect,
      entry.VoltSelectContent,
      entry.VoltSelectItem,
      entry.VoltCombobox,
    ],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly side = (params.get('side') ?? 'right') as
      'left' | 'right' | 'top' | 'bottom';
    protected readonly oversized = params.has('oversized');
    protected readonly autoTrack = params.get('track') === 'auto';
    protected readonly submitted = signal('');
    protected readonly email = new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    });
    protected readonly about = new FormControl('', { nonNullable: true });
    protected readonly zone = new FormControl<string | null>(null);
    protected readonly countries = [
      'España',
      'Україна',
      'Reino Unido de Gran Bretaña e Irlanda del Norte',
    ];
  }
  return Fixture;
}

export const DrawerFormPrimitives = fixture('app-drawer-form-primitives', primitives);
export const DrawerFormQuartz = fixture('app-drawer-form-quartz', quartz);
