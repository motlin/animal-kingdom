import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vite-plus/test';

const read = (path: string): Buffer => readFileSync(join(process.cwd(), path));
const page = new DOMParser().parseFromString(read('index.html').toString('utf8'), 'text/html');

const ORIGIN = 'https://animal-kingdom.motlin.com';
const TITLE = 'Animal Kingdom: a hot-seat animal battle';
const DESCRIPTION =
	'A turn-based battle for 2 to 6 players on one screen. Each player picks an animal with a unique ability, then attacks, heals, shields and howls until one animal is left standing.';
const IMAGE_ALT =
	'The Animal Kingdom logo beside the game setup screen, with a Coyote and a Tiger picked for two players';

// Crawlers for link previews read the HTML as served and run no script, so the tags have to be in the page's own head.
test("the page's head carries the tags link previews read", () =>
{
	const tags = [...page.head.querySelectorAll('meta[name], meta[property]')]
		.map((meta) => [meta.getAttribute('name') ?? meta.getAttribute('property'), meta.getAttribute('content')])
		.filter(([key]) => key !== 'viewport');
	expect(tags).toStrictEqual([
		['description', DESCRIPTION],
		['og:type', 'website'],
		['og:site_name', 'Animal Kingdom'],
		['og:title', TITLE],
		['og:description', DESCRIPTION],
		['og:url', `${ORIGIN}/`],
		['og:image', `${ORIGIN}/og.jpg`],
		['og:image:width', '1200'],
		['og:image:height', '630'],
		['og:image:alt', IMAGE_ALT],
		['twitter:card', 'summary_large_image'],
		['twitter:title', TITLE],
		['twitter:description', DESCRIPTION],
		['twitter:image', `${ORIGIN}/og.jpg`],
	]);
});

// A JPEG's height and width follow the start-of-frame marker; the markers before it carry their own lengths.
function jpegSize(jpeg: Buffer): [number, number]
{
	let i = 2;
	while (jpeg[i + 1] !== 0xc0 && jpeg[i + 1] !== 0xc2)
	{
		i += 2 + jpeg.readUInt16BE(i + 2);
	}
	return [jpeg.readUInt16BE(i + 7), jpeg.readUInt16BE(i + 5)];
}

// WhatsApp is reported to drop preview images over 300KB.
const MAX_PREVIEW_BYTES = 300_000;

test('the preview image is a small 1200 by 630 JPEG', () =>
{
	const jpeg = read('public/og.jpg');
	expect(
		{
			signature: jpeg.subarray(0, 3).toString('hex'),
			size: jpegSize(jpeg),
			small: jpeg.length <= MAX_PREVIEW_BYTES,
		},
	).toStrictEqual(
		{
			signature: 'ffd8ff',
			size: [1200, 630],
			small: true,
		},
	);
});
