// schema.org data about the project and its skills, rendered by Layout's jsonLd
// prop.
import type { Skill } from "./skills";
import pkg from "../../package.json";
import { AUTHOR, DEFAULT_DESCRIPTION, REPO_URL, SITE_URL } from "./site";

/** The project itself, for the homepage. */
export const SOFTWARE_APPLICATION = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Clairvoyance",
  url: `${SITE_URL}/`,
  description: DEFAULT_DESCRIPTION,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  softwareVersion: pkg.version,
  license: `${REPO_URL}/blob/main/LICENSE`,
  isAccessibleForFree: true,
  image: `${SITE_URL}/og.png`,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", ...AUTHOR },
  sameAs: [REPO_URL, "https://skills.sh/codybrom/clairvoyance"],
};

/** A skill page: the skill as a TechArticle, plus its place in the site. */
export function skillJsonLd(skill: Skill): object[] {
  const url = `${SITE_URL}/skills/${skill.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: skill.title,
      description: skill.description,
      url,
      ...(skill.lastUpdated && { dateModified: skill.lastUpdated }),
      author: { "@type": "Person", ...AUTHOR },
      image: `${SITE_URL}/og.png`,
      isPartOf: { "@type": "SoftwareApplication", name: "Clairvoyance", url: `${SITE_URL}/` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Clairvoyance", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Skills", item: `${SITE_URL}/skills` },
        { "@type": "ListItem", position: 3, name: skill.title, item: url },
      ],
    },
  ];
}
