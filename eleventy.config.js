import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import embeds from "eleventy-plugin-embed-everything";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img"
import { createHash } from "crypto";
import { readFileSync, mkdirSync, existsSync, readdirSync } from "fs";
import { join, basename } from "path";

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function wrapText(text, maxCharsPerLine) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length > maxCharsPerLine && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.slice(0, 3);
}

function generateOgSvg(title) {
  const lines = wrapText(title, 28);
  const lineHeight = 76;
  const startY = 240;
  const titleLines = lines.map((line, i) =>
    `<text x="80" y="${startY + i * lineHeight}" font-family="sans-serif" font-size="64" font-weight="800" fill="#1A1A1A">${escapeXml(line)}</text>`
  ).join('\n    ');

  return `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#F2F0EC"/>
    <circle cx="104" cy="108" r="24" fill="#0B4DC7"/>
    ${titleLines}
    <text x="80" y="568" font-family="sans-serif" font-size="28" font-weight="500" fill="#696969">mijndertstuij.nl</text>
    <text x="1120" y="568" font-family="sans-serif" font-size="28" font-weight="500" fill="#696969" text-anchor="end">Mijndert Stuij</text>
  </svg>`;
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

// Notes have no title, so their share image shows the note itself
function generateNoteOgSvg(text, date) {
  const maxLines = 6;
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length > 40 && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s.,;:!?]*$/, '') + '…';
  }
  const lineHeight = 60;
  const startY = 220;
  const textLines = lines.map((line, i) =>
    `<text x="80" y="${startY + i * lineHeight}" font-family="sans-serif" font-size="44" font-weight="600" fill="#1A1A1A">${escapeXml(line)}</text>`
  ).join('\n    ');

  return `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#F2F0EC"/>
    <circle cx="104" cy="108" r="24" fill="#0B4DC7"/>
    <text x="148" y="118" font-family="sans-serif" font-size="28" font-weight="500" fill="#696969">${escapeXml(date)}</text>
    ${textLines}
    <text x="80" y="568" font-family="sans-serif" font-size="28" font-weight="500" fill="#696969">mijndertstuij.nl</text>
    <text x="1120" y="568" font-family="sans-serif" font-size="28" font-weight="500" fill="#696969" text-anchor="end">Mijndert Stuij</text>
  </svg>`;
}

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

  // Add a filter to format dates
  eleventyConfig.addFilter("postDate", dateObj => {
    const date = new Date(dateObj);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  });

  // Short ISO day (YYYY-MM-DD) for post lists. Uses the same local date
  // parts as postDate so both filters always agree on the day.
  eleventyConfig.addFilter("isoDay", dateObj => {
    const date = new Date(dateObj);
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  });

  // Compact date for the left column of feed rows ("Oct 25, 2026")
  eleventyConfig.addFilter("shortDate", dateObj => {
    return new Date(dateObj).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  });

  // Month helpers for the feed's month headings. They use local date parts, like the filters above.
  const monthKey = dateObj => {
    const date = new Date(dateObj);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  eleventyConfig.addFilter("monthKey", monthKey);

  // "November 2026"
  eleventyConfig.addFilter("monthName", dateObj => {
    return new Date(dateObj).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  });

  // Number of entries per month in a collection, keyed by monthKey ("2026-11")
  eleventyConfig.addFilter("monthCounts", collection => {
    const counts = {};
    for (const item of collection) {
      const key = monthKey(item.date);
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  });

  // The last twelve months up to the month of the build, for the bar chart in the tabs.
  // Each bar's height is a percentage of the busiest month.
  eleventyConfig.addFilter("pulse", collection => {
    const counts = {};
    for (const item of collection) {
      const key = monthKey(item.date);
      counts[key] = (counts[key] || 0) + 1;
    }
    const now = new Date();
    const months = [];
    for (let back = 11; back >= 0; back--) {
      const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
      months.push({
        label: date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
        count: counts[monthKey(date)] || 0
      });
    }
    const max = Math.max(1, ...months.map(m => m.count));
    return {
      total: months.reduce((sum, m) => sum + m.count, 0),
      months: months.map(m => ({ ...m, height: Math.round(m.count / max * 100) }))
    };
  });

  // ISO date filter for structured data and OG tags
  eleventyConfig.addFilter("isoDate", dateObj => {
    return new Date(dateObj).toISOString();
  });

	// Create a collection for all posts
	eleventyConfig.addCollection("posts", (collectionApi) => {
		return collectionApi.getFilteredByGlob(["src/posts/*.md", "src/weeknotes/*.md"])
	});

  // Short notes: a thought, maybe a link, no title
  eleventyConfig.addCollection("notes", (collectionApi) => {
    return collectionApi.getFilteredByGlob("src/notes/*.md")
  });

  // Everything in one dated stream for the homepage and the main feed
  eleventyConfig.addCollection("stream", (collectionApi) => {
    return collectionApi.getFilteredByGlob(["src/posts/*.md", "src/weeknotes/*.md", "src/notes/*.md"])
  });

  // Create a week notes collection
  eleventyConfig.addCollection("weeknotes", (collectionApi) => {
    return collectionApi.getFilteredByGlob("src/weeknotes/*.md")
  });

  // Create a collection for all posts except week notes
  eleventyConfig.addCollection("blogposts", (collectionApi) => {
    return collectionApi.getFilteredByGlob("src/posts/*.md")
  });

	eleventyConfig.addFilter("filterByTag", (posts, tag) => {
		return posts.filter(post => post.data.tags && post.data.tags.includes(tag));
	});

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

  // RSS feed for all posts
  eleventyConfig.addPlugin(feedPlugin, {
		type: "atom",
		outputPath: "/feed.xml",
		collection: {
			name: "stream"
		},
		metadata: {
			language: "en",
			title: "Mijndert Stuij",
			subtitle: "Lead platform engineer. Runner. Minimalist.",
			base: "https://mijndertstuij.nl",
			author: {
				name: "Mijndert Stuij",
				email: "mijndert@mijndertstuij.nl",
			}
		}
	});

  // JSON Feed for everything, same content as /feed.xml
  eleventyConfig.addPlugin(feedPlugin, {
    type: "json",
    outputPath: "/feed.json",
    collection: {
      name: "stream"
    },
    metadata: {
      language: "en",
      title: "Mijndert Stuij",
      subtitle: "Lead platform engineer. Runner. Minimalist.",
      base: "https://mijndertstuij.nl",
      author: {
        name: "Mijndert Stuij",
        email: "mijndert@mijndertstuij.nl",
      }
    }
  });

  // RSS feed for week notes
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/weeknotes-feed.xml",
    collection: {
      name: "weeknotes"
    },
    metadata: {
      language: "en",
      title: "Mijndert - Week Notes",
      subtitle: "Weekly notes and updates",
      base: "https://mijndertstuij.nl",
      author: {
        name: "Mijndert Stuij",
        email: "mijndert@mijndertstuij.nl",
      }
    }
  });

  // RSS feed for notes
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/notes-feed.xml",
    collection: {
      name: "notes"
    },
    metadata: {
      language: "en",
      title: "Mijndert Stuij - Notes",
      subtitle: "Short thoughts and links",
      base: "https://mijndertstuij.nl",
      author: {
        name: "Mijndert Stuij",
        email: "mijndert@mijndertstuij.nl",
      }
    }
  });

  // RSS feed for all posts excluding week notes
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/posts-feed.xml",
    collection: {
      name: "blogposts"
    },
    metadata: {
      language: "en",
      title: "Mijndert Stuij - Blog posts",
      subtitle: "Articles excluding week notes",
      base: "https://mijndertstuij.nl",
      author: {
        name: "Mijndert Stuij",
        email: "mijndert@mijndertstuij.nl",
      }
    }
  });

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
    const ogDir = join(dir.output, 'og');
    if (!existsSync(ogDir)) {
      mkdirSync(ogDir, { recursive: true });
    }

    const contentDirs = [join(dir.input, 'posts'), join(dir.input, 'weeknotes')];
    for (const contentDir of contentDirs) {
      if (!existsSync(contentDir)) continue;
      const files = readdirSync(contentDir).filter(f => f.endsWith('.md'));
      for (const file of files) {
        const slug = basename(file, '.md');
        const content = readFileSync(join(contentDir, file), 'utf-8');
        const titleMatch = content.match(/^title:\s*(.+)$/m);
        const title = titleMatch ? titleMatch[1].trim().replace(/^["']|["']$/g, '') : slug;
        const svg = generateOgSvg(title);
        await sharp(Buffer.from(svg)).png().toFile(join(ogDir, `${slug}.png`));
      }
    }

    // Notes: the image shows the note's text and date. They go in their own
    // folder, named like the note's URL (the date prefix is dropped).
    const notesDir = join(dir.input, 'notes');
    if (existsSync(notesDir)) {
      const noteOgDir = join(ogDir, 'notes');
      mkdirSync(noteOgDir, { recursive: true });
      for (const file of readdirSync(notesDir).filter(f => f.endsWith('.md'))) {
        const slug = basename(file, '.md').replace(/^\d{4}-\d{2}-\d{2}-/, '');
        const content = readFileSync(join(notesDir, file), 'utf-8');
        const dateMatch = content.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m) || file.match(/^(\d{4}-\d{2}-\d{2})/);
        const date = dateMatch
          ? new Date(`${dateMatch[1]}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : '';
        const svg = generateNoteOgSvg(noteText(content), date);
        await sharp(Buffer.from(svg)).png().toFile(join(noteOgDir, `${slug}.png`));
      }
    }

    // Default OG image for non-post pages
    const defaultSvg = generateOgSvg('Mijndert Stuij');
    await sharp(Buffer.from(defaultSvg)).png().toFile(join(ogDir, 'default.png'));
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