import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import embeds from "eleventy-plugin-embed-everything";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img"
import { createHash } from "crypto";
import { readFileSync, mkdirSync, existsSync, readdirSync } from "fs";
import { join, basename } from "path";

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// Breaks text into lines of at most maxCharsPerLine characters, on spaces
function wrapText(text, maxCharsPerLine) {
  const lines = [];
  let currentLine = '';
  for (const word of text.split(' ')) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length > maxCharsPerLine && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

// The site's colour for each kind of entry, as in css/base.css
const kindColors = { post: '#1f5aff', weeknote: '#a16207', note: '#7c3aed', page: '#1f5aff' };

// The share image, in the site's colours: a dot in the colour of the entry's kind, the lines of text,
// and the site and name along the bottom. A date, if given, goes beside the dot.
function ogSvg(lines, { kind, fontSize, fontWeight, lineHeight, startY, date }) {
  const small = 'font-family="sans-serif" font-size="28" font-weight="500" fill="#70706b"';
  return `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#fbfbfa"/>
    <circle cx="104" cy="108" r="24" fill="${kindColors[kind]}"/>
    ${date ? `<text x="148" y="118" ${small}>${escapeXml(date)}</text>` : ''}
    ${lines.map((line, i) =>
      `<text x="80" y="${startY + i * lineHeight}" font-family="sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="#1a1a1a">${escapeXml(line)}</text>`
    ).join('\n    ')}
    <text x="80" y="568" ${small}>mijndertstuij.nl</text>
    <text x="1120" y="568" ${small} text-anchor="end">Mijndert Stuij</text>
  </svg>`;
}

// Posts and weeknotes show their title, in at most three lines
function generateOgSvg(title, kind) {
  return ogSvg(wrapText(title, 28).slice(0, 3), { kind, fontSize: 64, fontWeight: 800, lineHeight: 76, startY: 240 });
}

// Notes have no title, so their share image shows the note itself, cut off after six lines
function generateNoteOgSvg(text, date) {
  const maxLines = 6;
  const lines = wrapText(text, 40);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s.,;:!?]*$/, '') + '…';
  }
  return ogSvg(lines, { kind: 'note', fontSize: 44, fontWeight: 600, lineHeight: 60, startY: 220, date });
}

// Plain text of a note's Markdown body, for its share image
function noteText(source) {
  return source
    .replace(/^---[\s\S]*?---/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// What a source file is, from the folder it is in: "post", "weeknote", "note" or "page"
function kind(inputPath) {
  if (inputPath.includes('/weeknotes/')) return 'weeknote';
  if (inputPath.includes('/notes/')) return 'note';
  if (inputPath.includes('/posts/')) return 'post';
  return 'page';
}

// The month ("2026-11") or year ("2026") a date falls in, from local date parts like the date filters below.
// The feed's headings and the bar chart group entries by it.
function periodKey(dateObj, period) {
  const date = new Date(dateObj);
  return period === 'year' ? `${date.getFullYear()}` : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// Number of entries per month or year in a collection, keyed by periodKey
function periodCounts(collection, period) {
  const counts = {};
  for (const item of collection) {
    const key = periodKey(item.date, period);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

const collections = {
  posts: ["src/posts/*.md", "src/weeknotes/*.md"],                     // posts and weeknotes, for related posts
  blogposts: "src/posts/*.md",                                         // posts without the weeknotes
  weeknotes: "src/weeknotes/*.md",
  notes: "src/notes/*.md",                                             // short notes: a thought, maybe a link, no title
  stream: ["src/posts/*.md", "src/weeknotes/*.md", "src/notes/*.md"],  // everything, for the homepage and the main feeds
};

// type, output path, collection, title, subtitle
const feeds = [
  ["atom", "/feed.xml", "stream", "Mijndert Stuij", "Lead platform engineer. Runner. Minimalist."],
  ["json", "/feed.json", "stream", "Mijndert Stuij", "Lead platform engineer. Runner. Minimalist."],
  ["atom", "/weeknotes-feed.xml", "weeknotes", "Mijndert - Week Notes", "Weekly notes and updates"],
  ["atom", "/notes-feed.xml", "notes", "Mijndert Stuij - Notes", "Short thoughts and links"],
  ["atom", "/posts-feed.xml", "blogposts", "Mijndert Stuij - Blog posts", "Articles excluding week notes"],
];

export default async function(eleventyConfig) {

  // Cache-busting filter: appends a content hash to asset URLs
  eleventyConfig.addFilter("cacheBust", (url) => {
    const filePath = `src${url}`;
    try {
      const content = readFileSync(filePath);
      const hash = createHash("md5").update(content).digest("hex").slice(0, 8);
      return `${url}?v=${hash}`;
    } catch {
      return url;
    }
  });

  // Dates: "October 25, 2026" on a post, "Oct 25, 2026" in the left column of feed rows,
  // "October 2026" or "2026" for the feed's headings, and ISO for structured data and OG tags
  const formatDate = options => dateObj => new Date(dateObj).toLocaleDateString('en-US', options);
  eleventyConfig.addFilter("postDate", formatDate({ year: 'numeric', month: 'long', day: 'numeric' }));
  eleventyConfig.addFilter("shortDate", formatDate({ year: 'numeric', month: 'short', day: 'numeric' }));
  eleventyConfig.addFilter("periodName", (dateObj, period) => formatDate(period === 'year' ? { year: 'numeric' } : { year: 'numeric', month: 'long' })(dateObj));
  eleventyConfig.addFilter("isoDate", dateObj => new Date(dateObj).toISOString());

  eleventyConfig.addFilter("kind", kind);
  eleventyConfig.addFilter("periodKey", periodKey);
  eleventyConfig.addFilter("periodCounts", periodCounts);

  // The last twelve months up to the month of the build, for the bar chart in the tabs.
  // Each bar's height is a percentage of the busiest month.
  eleventyConfig.addFilter("pulse", collection => {
    const counts = periodCounts(collection, 'month');
    const now = new Date();
    const months = [];
    for (let back = 11; back >= 0; back--) {
      const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
      months.push({
        label: date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
        count: counts[periodKey(date, 'month')] || 0
      });
    }
    const max = Math.max(1, ...months.map(m => m.count));
    return {
      total: months.reduce((sum, m) => sum + m.count, 0),
      months: months.map(m => ({ ...m, height: Math.round(m.count / max * 100) }))
    };
  });

  for (const [name, glob] of Object.entries(collections)) {
    eleventyConfig.addCollection(name, collectionApi => collectionApi.getFilteredByGlob(glob));
  }

  // Related posts filter: finds posts sharing the most tags with the current post
  eleventyConfig.addFilter("relatedPosts", (pageUrl, tags, collection) => {
    if (!tags || !tags.length) return [];
    return collection
      .filter(p => p.url !== pageUrl && p.data.tags)
      .map(p => ({
        post: p,
        shared: p.data.tags.filter(t => tags.includes(t)).length
      }))
      .filter(p => p.shared > 0)
      .sort((a, b) => b.shared - a.shared || b.post.date - a.post.date)
      .slice(0, 2)
      .map(p => p.post);
  });

  // Watch non-template files
  eleventyConfig.addWatchTarget("./src/_data");

  // Embeds plugin
  eleventyConfig.addPlugin(embeds);

  for (const [type, outputPath, name, title, subtitle] of feeds) {
    eleventyConfig.addPlugin(feedPlugin, {
      type,
      outputPath,
      collection: { name },
      metadata: {
        language: "en",
        title,
        subtitle,
        base: "https://mijndertstuij.nl",
        author: {
          name: "Mijndert Stuij",
          email: "mijndert@mijndertstuij.nl",
        }
      }
    });
  }

  // Image transformation
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    extensions: "html",
    widths: [800, 500, 300],
    defaultAttributes: {
      sizes: "90vw",
      loading: "lazy",
      decoding: "async",
    },
  });

  // Generate OG images after build
  eleventyConfig.on('eleventy.after', async ({ dir }) => {
    const sharp = (await import('sharp')).default;
    const writePng = (svg, ...path) => sharp(Buffer.from(svg)).png().toFile(join(dir.output, 'og', ...path));
    const markdownFiles = folder => {
      const path = join(dir.input, folder);
      return existsSync(path) ? readdirSync(path).filter(f => f.endsWith('.md')).map(f => [f, readFileSync(join(path, f), 'utf-8')]) : [];
    };
    mkdirSync(join(dir.output, 'og', 'notes'), { recursive: true });

    for (const folder of ['posts', 'weeknotes']) {
      for (const [file, content] of markdownFiles(folder)) {
        const slug = basename(file, '.md');
        const titleMatch = content.match(/^title:\s*(.+)$/m);
        const title = titleMatch ? titleMatch[1].trim().replace(/^["']|["']$/g, '') : slug;
        await writePng(generateOgSvg(title, kind(`/${folder}/`)), `${slug}.png`);
      }
    }

    // Notes: the image shows the note's text and date. They go in their own
    // folder, named like the note's URL (the date prefix is dropped).
    for (const [file, content] of markdownFiles('notes')) {
      const slug = basename(file, '.md').replace(/^\d{4}-\d{2}-\d{2}-/, '');
      const dateMatch = content.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m) || file.match(/^(\d{4}-\d{2}-\d{2})/);
      const date = dateMatch
        ? new Date(`${dateMatch[1]}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : '';
      await writePng(generateNoteOgSvg(noteText(content), date), 'notes', `${slug}.png`);
    }

    // Default OG image for non-post pages
    await writePng(generateOgSvg('Mijndert Stuij', 'page'), 'default.png');
  });

  // Copy assets
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/favicon/");
  eleventyConfig.addPassthroughCopy({ 'src/CNAME': '/CNAME' });
  eleventyConfig.addPassthroughCopy({ 'src/llms.txt': '/llms.txt' });

  // Set templating engine and input/output directories
  return {
    markdownTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dir: {
      input: "src",
      output: "dist",
    },
  };

}
