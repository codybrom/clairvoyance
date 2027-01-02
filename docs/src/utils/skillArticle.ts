// A skill's Markdown as the article on its page: linked to the other skills and
// to its files on GitHub, with a heading list for the "On this page" nav.
import { Marked } from "marked";
import { fillArguments } from "./markdown";
import { REPO_URL } from "./site";
import { getAllSkills, type Skill } from "./skills";

export interface SkillArticle {
  html: string;
  /** The h2s and h3s, in order. */
  toc: { id: string; html: string; level: number }[];
}

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** Skills link their own files with relative paths, and name other skills in bold. */
function markedFor(skill: Skill): Marked {
  const files = `${REPO_URL}/blob/main/skills/${skill.slug}`;
  const skillsBySlug = new Map(getAllSkills().map((s) => [s.slug, s]));
  return new Marked({
    renderer: {
      link({ href, title, tokens }) {
        const isRelative = !/^(https?:|\/\/|#)/.test(href);
        const url = isRelative ? `${files}/${href}` : href;
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${url}"${titleAttr}>${this.parser.parseInline(tokens)}</a>`;
      },
      codespan({ text }) {
        const code = `<code>${escapeHtml(text)}</code>`;
        const isItsFile = skill.references.some((file) => text === `references/${file}`);
        return isItsFile ? `<a href="${files}/${text}" class="code-file-link">${code}</a>` : code;
      },
      strong({ text, tokens }) {
        const linked = skillsBySlug.get(text);
        if (!linked) return `<strong>${this.parser.parseInline(tokens)}</strong>`;
        return `<a href="/skills/${linked.slug}" class="skill-link" style="--pillar-hue:${linked.pillarHue}" data-pillar-icon="${linked.pillarIcon}">${linked.title}</a>`;
      },
    },
  });
}

/**
 * A quote from John Ousterhout as a textbook-style cutaway. The photo's license
 * requires the credit and the link with every use.
 */
function johnSays(quote: string, book: string): string {
  // Text area grows with the square of its size, so scaling by 1/√length makes
  // every quote fill about the same space beside the photo.
  const fit = (100 / Math.sqrt(quote.replace(/&\w+;/g, "'").length)).toFixed(2);
  return `<figure class="john-says" style="--quote-fit: ${fit}">
  <img src="/images/john-ousterhout.webp" width="760" height="664" loading="lazy" alt="John Ousterhout holding a headset to his ear" />
  <blockquote>${quote}</blockquote>
  <figcaption>John Ousterhout, <cite>${book}</cite></figcaption>
  <p class="photo-credit">Photo: <a href="https://www.facesofopensource.com/john-ousterhout/">Faces of Open Source / Peter Adams</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" title="Cropped from the original">CC BY-NC-SA 4.0</a></p>
</figure>`;
}

export function skillArticle(skill: Skill): SkillArticle {
  const description = `<div class="skill-description"><span class="skill-description-label">Description for AI Agent:</span><p>${skill.description}</p></div>`;
  const toc: SkillArticle["toc"] = [];
  const usedIds = new Map<string, number>();

  // How to handle an argument is for the agent, and means nothing to a reader.
  const markdown = fillArguments({ ...skill, content: skill.content.replace(/^When invoked with \$ARGUMENTS.*\n/m, "") });
  const html = (markedFor(skill).parse(markdown) as string)
    // The page has its own h1.
    .replace(/<h1>[^<]*<\/h1>/, description)
    .replace(
      /<blockquote>\s*<p>(?:&quot;|")(.*?)(?:&quot;|")\s*—\s*John Ousterhout,\s*<em>([^<]+)<\/em><\/p>\s*<\/blockquote>/g,
      (_match, quote, book) => johnSays(`&ldquo;${quote.replaceAll("&#39;", "&rsquo;")}&rdquo;`, book),
    )
    // Anyone else's quotes only need the credit marked up.
    .replace(/\s*—\s*([^<,]+),\s*<em>([^<]+)<\/em>/g, "<cite>— $1, <em>$2</em></cite>")
    .replace(/<(h[234])>(.*?)<\/\1>/g, (_match, tag, inner) => {
      const plain = inner.replace(/<[^>]+>/g, "");
      const base = plain
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      const uses = (usedIds.get(base) ?? 0) + 1;
      usedIds.set(base, uses);
      const id = uses > 1 ? `${base}-${uses}` : base;
      if (tag !== "h4") toc.push({ id, html: plain, level: Number(tag[1]) });
      return `<${tag} id="${id}"><a href="#${id}" class="heading-link">${inner}</a></${tag}>`;
    });
  return { html, toc };
}
