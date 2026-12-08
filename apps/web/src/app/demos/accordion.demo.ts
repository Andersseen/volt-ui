import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltAccordion, VoltAccordionItem, VoltAccordionTrigger, VoltAccordionContent } from 'volt';

@Component({
  selector: 'app-accordion-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAccordion, VoltAccordionItem, VoltAccordionTrigger, VoltAccordionContent],
  templateUrl: './accordion.demo.html',
})
export class AccordionDemo {}
