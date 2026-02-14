import type { PartialBlock } from "@blocknote/core";

type TFunction = (key: string) => string;

/**
 * Returns BlockNote blocks for the welcome/template content shown when starting a new article.
 * Used to reduce "blank page" anxiety and introduce editor features.
 */
export function getWelcomeBlocks(t: TFunction): PartialBlock[] {
  const p = (text: string): PartialBlock => ({
    type: "paragraph",
    content: [{ type: "text", text, styles: {} }],
  });
  const h2 = (text: string): PartialBlock => ({
    type: "heading",
    props: { level: 2 },
    content: [{ type: "text", text, styles: {} }],
  });
  const bullet = (text: string): PartialBlock => ({
    type: "bulletListItem",
    content: [{ type: "text", text, styles: {} }],
  });

  return [
    p(t("createArticle.welcomeGreeting")),
    p(t("createArticle.welcomeTemplateNote")),
    h2(t("createArticle.welcomeFeaturesTitle")),
    bullet(t("createArticle.welcomeFeature1")),
    bullet(t("createArticle.welcomeFeature2")),
    bullet(t("createArticle.welcomeFeature3")),
    bullet(t("createArticle.welcomeFeature4")),
    h2(t("createArticle.welcomeShortcutsTitle")),
    bullet(t("createArticle.welcomeShortcut1")),
    bullet(t("createArticle.welcomeShortcut2")),
    bullet(t("createArticle.welcomeShortcut3")),
    h2(t("createArticle.welcomeHowToTitle")),
    p(t("createArticle.welcomeHowToBody")),
  ];
}
