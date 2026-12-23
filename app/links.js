// Missing routes are errors, never a fallback search or a filesystem path.
const sites = {
  'web-search':'www.google.com/', 'quick-answers':'www.google.com/', weather:'weather.com/',
  nearby:'www.google.com/maps/search/places+near+me/', maps:'www.google.com/maps/dir/',
  news:'news.google.com/', 'image-search':'images.google.com/', 'video-search':'www.bing.com/videos/',
  youtube:'www.youtube.com/', wikipedia:'www.wikipedia.org/', reddit:'www.reddit.com/search/',
  'github-search':'github.com/search', stackoverflow:'stackoverflow.com/questions',
  'docs-search':'developer.mozilla.org/', shopping:'shopping.google.com/', 'price-check':'camelcamelcamel.com/',
  flights:'www.google.com/travel/flights', stays:'www.google.com/travel/hotels', events:'www.eventbrite.com/',
  recipes:'www.allrecipes.com/', jobs:'www.indeed.com/', dictionary:'www.merriam-webster.com/',
  translate:'translate.google.com/', research:'scholar.google.com/', markets:'www.google.com/finance/',
  'reddit-trends':'www.reddit.com/r/popular/', 'daily-planner':'www.canva.com/planners/templates/daily/',
  'meeting-agenda':'www.canva.com/documents/templates/meeting-agenda/', 'habit-tracker':'habitica.com/',
  'focus-sounds':'mynoise.net/', reminders:'tasks.google.com/', calendar:'calendar.google.com/',
  'email-writing':'www.grammarly.com/ai/ai-writing-tools/email-writer',
  'focus-mode':'todoist.com/productivity-methods/pomodoro-technique',
  'text-diff':'www.diffchecker.com/text-compare/', 'html-entities':'mothereff.in/html-entities',
  readability:'hemingwayapp.com/', 'character-map':'symbl.cc/', 'jwt-decoder':'jwt.io/',
  'cron-helper':'crontab.guru/', 'sql-format':'sqlformat.org/', 'html-minify':'www.willpeavy.com/tools/minifier/',
  'css-minify':'www.toptal.com/developers/cssminifier', 'js-minify':'www.toptal.com/developers/javascript-minifier',
  'http-status':'developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status', 'ip-lookup':'whatismyipaddress.com/',
  'dns-lookup':'dns.google/', 'git-guide':'git-scm.com/docs', 'npm-search':'www.npmjs.com/',
  'api-docs':'devdocs.io/', 'regex-reference':'www.regular-expressions.info/quickstart.html',
  'dev-tools':'it-tools.tech/', 'number-base':'www.rapidtables.com/convert/number/base-converter.html',
  'pace-calculator':'www.calculator.net/pace-calculator.html', 'fuel-calculator':'www.calculator.net/fuel-cost-calculator.html',
  'cooking-converter':'www.convert-me.com/en/convert/cooking/', 'compound-interest':'www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator',
  'bmi-calculator':'www.calculator.net/bmi-calculator.html', 'qr-code':'www.qrcode-monkey.com/',
  'markdown-export':'stackedit.io/app', 'pdf-tools':'www.ilovepdf.com/', 'background-removal':'www.remove.bg/',
  'pdf-merge':'www.ilovepdf.com/merge_pdf', 'audio-convert':'online-audio-converter.com/',
  'video-compress':'www.freeconvert.com/video-compressor', 'photo-metadata':'exif.tools/',
  'file-hash':'emn178.github.io/online-tools/sha256_checksum.html', 'file-compare':'www.diffchecker.com/',
  currency:'www.xe.com/currencyconverter/', 'grocery-list':'keep.google.com/', 'meal-planner':'www.eatthismuch.com/',
  'color-palette':'coolors.co/generate', 'zip-code':'tools.usps.com/zip-code-lookup.htm',
  holidays:'www.timeanddate.com/holidays/', 'road-trip':'roadtrippers.com/', 'travel-checklist':'www.packtor.com/',
  'plant-care':'www.rhs.org.uk/plants', 'pet-care':'www.aspca.org/pet-care', 'movie-finder':'www.justwatch.com/',
  'book-finder':'openlibrary.org/', 'music-finder':'open.spotify.com/search', 'gift-ideas':'www.etsy.com/gifts',
  'help-center':'github.com/MOOKIEPIE/Mount#readme'
};
export function destination(id, query) {
  if (!Object.hasOwn(sites,id)) throw Error('No website configured.');
  const url = new URL('https://' + sites[id]);
  if (query && ['web-search','quick-answers'].includes(id)) {
    url.pathname = '/search';
    url.searchParams.set('q',query);
  }
  return url.href;
}

export async function launch(url, host = window) {
  const target = new URL(url);
  if(target.protocol !== 'https:' || target.username || target.password || /[\\\x00-\x1f]/.test(url))
    throw Error('Expected a secure web address.');
  if(host.__TAURI__) return host.__TAURI__.core.invoke('open_url',{url:target.href});
  const link = host.document.createElement('a');
  link.href = target.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.click();
}
