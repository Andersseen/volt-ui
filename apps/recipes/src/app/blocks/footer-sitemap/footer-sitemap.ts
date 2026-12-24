import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LmnGithubIcon } from 'lumen-icons';
import { VoltBadge, VoltSeparator } from 'volt';

interface LinkColumn {
  readonly heading: string;
  readonly links: readonly string[];
}

/**
 * A documentation footer: the version being read, five columns of links and a status line. For a shop
 * footer with a newsletter, use the footer columns block.
 *
 * The columns answer to the width of the footer, not of the window. To adapt it, fill `columns`, set
 * `version` from your build and point the status line at your real status page.
 */
@Component({
  selector: 'app-footer-sitemap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge, VoltSeparator, LmnGithubIcon],
  template: `
    <footer class="@container border-t border-border bg-background px-4 pb-10 pt-16 @2xl:px-6">
      <div class="mx-auto max-w-6xl">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p class="flex items-center gap-3 text-lg font-semibold tracking-tight">
            Tramo docs
            <volt-badge variant="secondary" class="font-mono">{{ version }}</volt-badge>
          </p>
          <p class="text-sm text-muted-foreground">
            Reading an older version?
            <a href="#" class="footer-link" (click)="$event.preventDefault()">See what changed</a>
          </p>
        </div>

        <nav
          class="mt-10 grid grid-cols-2 gap-8 @2xl:grid-cols-3 @4xl:grid-cols-5"
          aria-label="Footer"
        >
          @for (column of columns; track column.heading) {
            <div class="min-w-0">
              <h3 class="text-sm font-semibold">{{ column.heading }}</h3>
              <ul class="mt-4 space-y-2.5 text-sm">
                @for (link of column.links; track link) {
                  <li>
                    <a href="#" class="footer-link break-words" (click)="$event.preventDefault()">
                      {{ link }}
                    </a>
                  </li>
                }
              </ul>
            </div>
          }
        </nav>

        <volt-separator class="mt-14" />

        <div
          class="flex flex-col items-center justify-between gap-4 pt-6 text-sm text-muted-foreground @md:flex-row"
        >
          <p>&copy; {{ year }} Tramo</p>

          <div class="flex items-center gap-5">
            <a href="#" class="flex items-center gap-2" (click)="$event.preventDefault()">
              <span class="status-dot h-2 w-2 rounded-full bg-success" aria-hidden="true"></span>
              <span class="footer-link">All systems operational</span>
            </a>
            <a
              href="#"
              class="text-muted-foreground transition-colors hover:text-foreground"
              aria-label="GitHub"
              (click)="$event.preventDefault()"
            >
              <lmn-github [size]="16" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: `
    /* A gradient sized to 0% and grown to 100% animates; text-decoration does not. */
    .footer-link {
      color: var(--muted-foreground);
      text-decoration: none;
      background-image: linear-gradient(currentColor, currentColor);
      background-repeat: no-repeat;
      background-position: 0 100%;
      background-size: 0% 1px;
      transition:
        background-size 300ms cubic-bezier(0.22, 1, 0.36, 1),
        color 200ms ease;
    }

    .footer-link:hover,
    .footer-link:focus-visible {
      color: var(--foreground);
      background-size: 100% 1px;
    }

    .status-dot {
      animation: status-pulse 2.4s ease-in-out infinite;
    }

    @keyframes status-pulse {
      0%,
      100% {
        opacity: 1;
        box-shadow: 0 0 0 0 color-mix(in oklch, var(--success) 45%, transparent);
      }
      70% {
        opacity: 0.7;
        box-shadow: 0 0 0 6px transparent;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .footer-link {
        transition: color 200ms ease;
        background-size: 0% 1px;
      }

      .footer-link:hover,
      .footer-link:focus-visible {
        background-size: 100% 1px;
      }

      .status-dot {
        animation: none;
      }
    }
  `,
})
export class FooterSitemap {
  protected readonly year = new Date().getFullYear();
  protected readonly version = 'v4.2';

  protected readonly columns: readonly LinkColumn[] = [
    {
      heading: 'Start',
      links: ['Install', 'First deploy', 'Connect a repository', 'Add a domain', 'Move from FTP'],
    },
    {
      heading: 'Guides',
      links: ['Previews', 'Variables', 'Rollbacks', 'Scheduled jobs', 'Monorepos', 'Teams'],
    },
    {
      heading: 'Command line',
      links: ['tramo deploy', 'tramo logs', 'tramo env', 'tramo rollback', 'tramo domains'],
    },
    {
      heading: 'Reference',
      links: ['tramo.json', 'HTTP API', 'Webhooks', 'Regions', 'Limits', 'Error codes'],
    },
    {
      heading: 'Help',
      links: ['Troubleshooting', 'Release notes', 'Forum', 'Report a bug', 'Security'],
    },
  ];
}
