import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltCard,
  VoltCardHeader,
  VoltCardTitle,
  VoltCardDescription,
  VoltCardContent,
  VoltCardFooter,
  VoltFormField,
  VoltInput,
  VoltLabel,
  VoltNativeButton,
} from 'volt';

@Component({
  selector: 'app-card-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltCard,
    VoltCardHeader,
    VoltCardTitle,
    VoltCardDescription,
    VoltCardContent,
    VoltCardFooter,
    VoltFormField,
    VoltInput,
    VoltLabel,
    VoltNativeButton,
  ],
  templateUrl: './card.demo.html',
})
export class CardDemo {}
