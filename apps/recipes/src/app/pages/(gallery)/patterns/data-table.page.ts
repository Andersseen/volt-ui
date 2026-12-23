import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataTableRecipe } from '../../../patterns/data-table/data-table';
import { RecipeShowcase } from '../../../components/recipe-showcase';
import { recipeBySlug } from '../../../lib/recipes-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../patterns/data-table/data-table.ts?raw';

@Component({
  selector: 'app-recipe-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RecipeShowcase, DataTableRecipe],
  template: `
    <app-recipe-showcase [recipe]="recipe" [code]="code">
      <app-data-table-recipe />
    </app-recipe-showcase>
  `,
})
export default class RecipeDataTablePage {
  protected readonly recipe = recipeBySlug('data-table');
  protected readonly code = toConsumerSource(source);
}
