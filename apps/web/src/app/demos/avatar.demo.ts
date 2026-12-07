import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltAvatar, VoltAvatarFallback, VoltAvatarImage } from 'volt';

@Component({
  selector: 'app-avatar-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAvatar, VoltAvatarImage, VoltAvatarFallback],
  templateUrl: './avatar.demo.html',
})
export class AvatarDemo {}
