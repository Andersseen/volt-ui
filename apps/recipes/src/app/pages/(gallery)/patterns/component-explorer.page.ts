import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentExplorer } from '../../../patterns/component-explorer/component-explorer';
import { RecipeShowcase } from '../../../components/recipe-showcase';
import { recipeBySlug } from '../../../lib/recipes-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../patterns/component-explorer/component-explorer.ts?raw';

@Component({
  selector: 'app-recipe-component-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RecipeShowcase, ComponentExplorer],
  template: `
    <app-recipe-showcase [recipe]="recipe" [code]="code">
      <app-component-explorer />
    </app-recipe-showcase>
  `,
})
export default class RecipeComponentExplorerPage {
  protected readonly recipe = recipeBySlug('component-explorer');
  protected readonly code = toConsumerSource(source);
}
