import { ChangeDetectionStrategy, Component, DOCUMENT, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LmnGithubIcon } from 'lumen-icons';
import { VoltBadge, VoltNativeButton } from 'volt';
import { injectAppI18n } from '../i18n/i18n';
import { LanguageSwitcher } from './language-switcher';
import { SiteMobileMenu } from './site-mobile-menu';
import type { SiteNavCollapse, SiteNavLink } from './site-nav';
import { ThemeSwitcher } from './theme-switcher';

const ACTIVE = 'bg-accent text-accent-foreground ring-1 ring-inset ring-primary/50';

/**
 * The header both sites share, so voltui.dev and Volt UI Recipes read as one family: the glowing
 * mark and gradient name, a badge beside it (the release on the docs, "Recipes" on Recipes), the
 * primary links on the right with one highlighted call-out, then GitHub, language, theme and the
 * drawer below `md`. Each app hands over its own translated, localized links.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    LmnGithubIcon,
    VoltBadge,
    VoltNativeButton,
    LanguageSwitcher,
    SiteMobileMenu,
    ThemeSwitcher,
  ],
  template: `
    <!--
      Skip link: the first stop on every page, visible once focused. It focuses <main> itself
      rather than following "#main-content", which <base href="/"> would turn into the home page.
    -->
    <a
      voltButton
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60]"
      (click)="skipToContent($event)"
      >{{ t('nav.skipToContent') }}</a
    >
    <header class="sticky top-0 z-50 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div
        class="mx-auto flex h-14 max-w-[90rem] items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 lg:px-8"
      >
        <div class="flex shrink-0 items-center gap-3">
          <a
            voltButton
            variant="ghost"
            [routerLink]="home()"
            class="h-auto gap-2 px-1.5 py-1 hover:opacity-80"
          >
            <div
              class="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg"
            >
              <div class="absolute inset-0 bg-primary opacity-20"></div>
              <img
                src="favicon.svg"
                width="32"
                height="32"
                [alt]="t('nav.logoAlt')"
                class="relative z-10 h-full w-full object-cover"
              />
            </div>
            <!-- whitespace-nowrap: without it the words break onto separate lines as the nav grows. -->
            <span
              class="hidden whitespace-nowrap bg-gradient-to-r from-foreground to-foreground/60 bg-clip-text text-xl font-bold tracking-tight text-transparent sm:inline-flex"
            >
              {{ name() }}
            </span>
          </a>
          @if (badge()) {
            @if (badgeHref()) {
              <a
                voltButton
                variant="ghost"
                size="sm"
                [href]="badgeHref()"
                target="_blank"
                rel="noreferrer"
                class="hidden h-auto px-1 py-0.5 lg:inline-flex"
              >
                <volt-badge
                  variant="secondary"
                  class="border-none font-mono text-xs shadow-sm ring-1 ring-border/50 hover:ring-primary/50"
                >
                  {{ badge() }}
                </volt-badge>
                <span class="sr-only">{{ t('nav.releaseNotes') }} {{ t('nav.externalLink') }}</span>
              </a>
            } @else {
              <volt-badge
                variant="secondary"
                class="hidden border-none font-mono text-xs shadow-sm ring-1 ring-border/50 lg:inline-flex"
              >
                {{ badge() }}
              </volt-badge>
            }
          }
        </div>

        <div class="flex items-center gap-1 min-[360px]:gap-2 sm:gap-3">
          <nav [class]="navClasses[collapse()]" [attr.aria-label]="t('nav.main')">
            @for (link of links(); track link.label) {
              @if (link.path !== undefined) {
                <a
                  voltButton
                  variant="ghost"
                  [routerLink]="link.path"
                  [routerLinkActive]="active"
                  [routerLinkActiveOptions]="{ exact: !!link.exact }"
                  ariaCurrentWhenActive="page"
                  [class]="link.highlight ? highlight : 'transition-colors'"
                >
                  {{ link.label }}
                  @if (link.badge) {
                    <volt-badge aria-hidden="true" class="px-1.5 py-0 text-[10px]">{{
                      link.badge
                    }}</volt-badge>
                  }
                </a>
              } @else {
                <a
                  voltButton
                  variant="ghost"
                  [href]="link.href"
                  [class]="link.highlight ? highlight : 'transition-colors'"
                >
                  {{ link.label }}
                  @if (link.badge) {
                    <volt-badge aria-hidden="true" class="px-1.5 py-0 text-[10px]">{{
                      link.badge
                    }}</volt-badge>
                  }
                </a>
              }
            }
          </nav>

          <!-- What only one of the sites has: the docs' search. -->
          <ng-content select="[headerAction]" />

          <!--
            Below sm the GitHub link moves into the menu drawer: at 320px the row was 329px wide and
            cut the menu button off (audit 20261211 H-05, I-01, C-03, CT-04). display:none removes
            this copy from the tab order and the accessibility tree, so only one is ever reachable.
          -->
          <a
            voltButton
            variant="outline"
            size="icon"
            class="hidden sm:inline-flex"
            [href]="github()"
            target="_blank"
            rel="noreferrer"
            [attr.aria-label]="t('nav.github')"
          >
            <lmn-github [size]="20" />
          </a>
          <app-language-switcher />
          <app-theme-switcher />
          <app-site-mobile-menu [links]="links()" [collapse]="collapse()" [github]="github()" />
        </div>
      </div>
    </header>
  `,
})
export class SiteHeader {
  /** Shown beside the mark: "Volt UI", "Volt UI". The badge says which site this is. */
  readonly name = input.required<string>();
  readonly badge = input<string>('');
  /** Where the badge leads (the release notes of the version it names), or nothing. */
  readonly badgeHref = input<string>('');
  /** The localized root of this site. */
  readonly home = input.required<string>();
  readonly links = input.required<readonly SiteNavLink[]>();
  readonly github = input.required<string>();
  readonly collapse = input<SiteNavCollapse>('md');

  protected readonly t = injectAppI18n().t;
  private readonly document = inject(DOCUMENT);
  protected readonly active = ACTIVE;

  protected skipToContent(event: Event): void {
    const main = this.document.getElementById('main-content');
    if (!main) return;
    event.preventDefault();
    main.focus();
  }
  protected readonly navClasses = {
    md: 'hidden items-center gap-1 md:flex',
    xl: 'hidden items-center gap-1 xl:flex',
  };
  protected readonly highlight =
    'gap-1.5 bg-primary/10 text-foreground hover:bg-primary hover:text-primary-foreground';
}
