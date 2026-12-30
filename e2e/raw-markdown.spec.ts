import { expect, test } from '@playwright/test';

/**
 * Copy keeps its links, code and emphasis in Markdown, and `<app-prose>` turns them into elements.
 * A page that prints the message with `{{ t(key) }}` instead shows the visitor `[text](/path)`.
 * Every page of the sitemap, in every language, read from the server's HTML.
 */
test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'needs the built worker (E2E_SERVER=wrangler)');

test('no page shows Markdown marks outside its code samples', async ({ request }) => {
  test.setTimeout(180_000);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [
    ...new Set(
      [...sitemap.matchAll(/https:\/\/voltui\.dev(\/[^"<\s]*)?/g)].map(match => match[1] ?? '/')
    ),
  ];
  expect(paths.length).toBeGreaterThan(100);

  const found: string[] = [];
  const queue = [...paths];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const text = (await (await request.get(path)).text())
        .replace(/<(script|style|pre|code|textarea)\b[\s\S]*?<\/\1>/g, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<[^>]+>/g, '\n');
      const mark = text.match(/.*(?:\]\(|\*\*\S|`[^`$\n]+`).*/);
      if (mark) found.push(`${path}: ${mark[0].trim().slice(0, 100)}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  expect(found).toEqual([]);
});
