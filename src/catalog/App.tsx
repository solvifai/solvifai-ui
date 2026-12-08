import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Command,
  Copy,
  Github,
  Menu,
  Palette,
  Shapes,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { SearchInput } from "../ui/SearchInput";
import { categories, components, type Category, type ComponentEntry } from "./components";
import guide from "./guidelines.md?raw";
import guideUrl from "./guidelines.md?url&no-inline";
import { brandSymbolUrl, Icons } from "./Icons";
import { TemplatePage, templates } from "./Templates";
import { ComponentPreview } from "./previews";
import { sourceUrl } from "./sources";

const repository = "https://github.com/solvifai/solvifai-ui";
const categoryLinks = {
  すべて: "#category-all",
  操作: "#category-actions",
  入力: "#category-inputs",
  状態表示: "#category-feedback",
  データ表示: "#category-data",
  ナビゲーション: "#category-navigation",
} satisfies Record<Category, string>;

const sections = [
  { label: "Docs", href: "#docs" },
  { label: "Components", href: "#components" },
  { label: "Templates", href: "#templates" },
] as const;
type Section = (typeof sections)[number]["label"];

const docs = [
  { href: "#guidelines", label: "UIガイド", icon: BookOpen, description: "画面を設計するときのルールと、AIに渡せるガイド。" },
  { href: "#tokens", label: "デザイントークン", icon: Palette, description: "SolvifAIで使う色とタイポグラフィ。" },
  { href: "#icons", label: "SolvifAIアイコン", icon: Shapes, description: "ブランド素材、ファイル形式、共通操作のアイコン。" },
];

type NavItem = { href: string; label: string; description: string; family?: string };

function componentNavItem(entry: ComponentEntry): NavItem {
  const family = "family" in entry ? entry.family : undefined;
  return {
    href: "#" + entry.id,
    label: entry.label,
    description: [family, entry.name, entry.category, entry.description].join(" "),
    family,
  };
}
const componentLinks = components.map(componentNavItem);

function SidebarLinks({ items, hash, searching, close }: {
  items: NavItem[]; hash: string; searching: boolean; close: () => void;
}) {
  const groups = new Map<string, NavItem[]>();
  for (const item of items) {
    const key = item.family ?? item.href;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  const link = (item: NavItem) => (
    <a key={item.href} href={item.href} aria-current={item.href === hash ? "page" : undefined}
      onClick={close}>{item.label}</a>
  );
  return [...groups].map(([key, entries]) => {
    if (!entries[0].family) return link(entries[0]);
    const active = entries.some((item) => item.href === hash);
    return (
      <details className="nav-family" key={key} open={active || searching}>
        <summary>{key}<ChevronDown size={15} aria-hidden="true" /></summary>
        <div>{entries.map(link)}</div>
      </details>
    );
  });
}

const directories = {
  Docs: { href: "#docs", title: "Documentation", description: "SolvifAIの画面を設計するためのガイドと素材。", items: docs },
  Components: { href: "#components", title: "Component library", description: "コンポーネントを選んで、動作とReactのコード例を確認できます。", items: componentLinks },
  Templates: { href: "#templates", title: "Templates", description: "複数のコンポーネントを組み合わせた画面と操作を試せます。", items: templates },
};

function matchesQuery(item: { label: string; description: string }, query: string) {
  return (item.label + " " + item.description).toLowerCase().includes(query.trim().toLowerCase());
}

function Directory({ section, query, category }: { section: Section; query: string; category: Category }) {
  const directory = directories[section];
  const entries = components.filter((entry) =>
    (category === "すべて" || entry.category === category) &&
    matchesQuery(componentNavItem(entry), query),
  );
  const directoryItems: ((typeof docs)[number] & { preview?: (typeof templates)[number]["preview"] })[] = section === "Docs" ? docs : templates;
  const resources = directoryItems.filter((item) => matchesQuery(item, query));
  const empty = section === "Components" ? !entries.length : !resources.length;
  return (
    <section className="directory">
      <header className="library-heading">
        <h1>{directory.title}</h1>
        <p>{directory.description}</p>
        {section === "Components" && (
          <div className="library-actions">
            <a href="#guidelines">UIガイドを読む</a>
            <a href="#templates">テンプレートを見る</a>
          </div>
        )}
      </header>
      {empty && <p className="empty-results" role="status">「{query}」に一致する項目はありません。</p>}
      {section === "Components" ? categories.map((group) => {
        const items = entries.filter((entry) => entry.category === group);
        if (!items.length) return null;
        return (
          <section className="library-group" key={group}>
            <h2>{group}</h2>
            <div className="component-grid">
              {items.map((entry) => (
                <article className="component-card" key={entry.id}>
                  <div className="card-preview" aria-hidden="true" inert>
                    <div className="preview-stage"><ComponentPreview id={entry.id} /></div>
                  </div>
                  <h3><a href={"#" + entry.id}>{entry.label}<span>{entry.name}</span></a></h3>
                </article>
              ))}
            </div>
          </section>
        );
      }) : (
        <div className={section === "Templates" ? "resource-grid template-grid" : "resource-grid"}>
          {resources.map((item) => {
            const Icon = item.icon;
            return (
              <a className="resource-card" key={item.href} href={item.href}>
                {item.preview && (
                  <div className="template-thumbnail">
                    <img src={item.preview.src} width={item.preview.width} height={item.preview.height}
                      alt="" loading="lazy" decoding="async" />
                  </div>
                )}
                <div className="resource-copy">
                  <Icon size={23} aria-hidden="true" />
                  <h2>{item.label}</h2><p>{item.description}</p>
                  <ArrowUpRight className="resource-arrow" size={17} aria-hidden="true" />
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}

function CopyCode({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const icon = status === "copied" ? <Check size={15} /> : <Copy size={15} />;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };
  return (
    <div className="copy-control">
      <button className="copy-button" type="button" onClick={copy}>
        {icon}
        {label}
      </button>
      <span role="status">
        {status === "copied"
          ? "コピーしました"
          : status === "error"
            ? "コピーできませんでした"
            : ""}
      </span>
    </div>
  );
}

function Detail({ entry }: { entry: ComponentEntry }) {
  return (
    <div className="document-page">
      <header className="document-heading">
        <h1>{entry.label}</h1>
        <code>{entry.name}</code>
        <p>{entry.description}</p>
      </header>
      <div className="preview-box">
        <div className="preview-bar">プレビュー</div>
        <div className="preview-stage">
          <ComponentPreview id={entry.id} />
        </div>
        <div className="variant-list">
          {entry.variants.map((variant) => (
            <span key={variant}>{variant}</span>
          ))}
        </div>
      </div>
      <section className="document-section">
        <h2>使い方</h2>
        <ul>
          {entry.guidance.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
      <section className="document-section">
        <h2>Reactコード例</h2>
        <div className="code-block">
          <div className="code-toolbar">
            <span>TSX</span>
            <CopyCode text={entry.code} label="コードをコピー" />
          </div>
          <pre tabIndex={0}>
            <code>{entry.code}</code>
          </pre>
        </div>
        <a className="source-link" href={repository + "/blob/main/src/ui/" + entry.file}>
          切り出した実装をGitHubで見る
          <ArrowUpRight size={15} />
        </a>
        <div>
          <a className="source-link" href={sourceUrl(entry.source)}>SolvifAI本体の実装元（権限が必要）</a>
        </div>
      </section>
      <a className="back-link" href="#components">
        <ArrowLeft size={16} />
        コンポーネント一覧へ
      </a>
    </div>
  );
}

const colorTokens = [
  { label: "ブランド", name: "brand-primary", value: "#327EE1" },
  { label: "アクセント", name: "brand-secondary", value: "#33AFDB" },
  { label: "本文", name: "text-primary", value: "#252525" },
  { label: "補足テキスト", name: "text-secondary", value: "#7C7C7C" },
  { label: "ページ背景", name: "background-bg", value: "#FBFBFB" },
  { label: "入力欄の境界線", name: "border-control", value: "#E9E9E9" },
] as const;

function Tokens() {
  return (
    <div className="document-page">
      <header className="document-heading">
        <h1>デザイントークン</h1>
        <p>SolvifAIの画面で使う、色と文字の基本値です。</p>
      </header>
      <section className="document-section">
        <h2>色</h2>
        <div className="token-grid">
          {colorTokens.map(({ label, name, value }) => (
            <div className="token" key={name}>
              <div
                className="token-swatch"
                style={{ backgroundColor: "var(--color-" + name + ")" }}
              />
              <div>
                <strong>{label}</strong>
                <code>{name}</code>
                <code>{value}</code>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="document-section">
        <h2>タイポグラフィ</h2>
        <div className="type-preview">
          <span>Aa あ</span>
          <div>
            <strong>Figtree / システムフォント</strong>
            <p>日本語は端末のフォントで表示します。</p>
          </div>
        </div>
      </section>
      <a className="source-link" href={repository + "/blob/main/src/ui/tokens.css"}>
        トークン定義をGitHubで見る
        <ArrowUpRight size={15} />
      </a>
    </div>
  );
}

const [guideRules, prompt] = guide.trim().split("## AIに渡すテンプレート");
const rules = [...guideRules.matchAll(/^\d+\. (.+)$/gm)].map((match) => match[1]);
const promptText = prompt.trim();

function Guidelines() {
  return (
    <div className="document-page">
      <header className="document-heading">
        <h1>UIガイド</h1>
        <p>SolvifAI v2の画面を作るときに、人とAIで共有するルールです。</p>
      </header>
      <section className="document-section">
        <h2>UIを作るときのルール</h2>
        <ol>
          {rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </section>
      <section className="document-section">
        <h2>AIに渡すテンプレート</h2>
        <div className="code-block">
          <div className="code-toolbar">
            <span>
              <Command size={15} />
              プロンプト
            </span>
            <CopyCode text={promptText} label="プロンプトをコピー" />
          </div>
          <pre className="prompt" tabIndex={0}>
            {promptText}
          </pre>
        </div>
        <a className="source-link" href={guideUrl} download="solvifai-ui-guide.md">
          Markdownをダウンロード
          <ArrowDownRight size={16} />
        </a>
      </section>
    </div>
  );
}

export function App() {
  const [hash, setHash] = useState(() => window.location.hash || "#components");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const entry = components.find(({ id }) => "#" + id === hash);
  const template = templates.find(({ href }) => href === hash);
  const doc = docs.find(({ href }) => href === hash);
  const section: Section = doc || hash === "#docs" ? "Docs" : template || hash === "#templates" ? "Templates" : "Components";
  const directory = directories[section];
  const isOverview = !entry && !template && !doc;
  const category = categories.find((item) => categoryLinks[item] === hash) ?? "すべて";
  const title = entry?.label ?? template?.label ?? doc?.label ?? section;
  const sidebarItems = directory.items.filter((item) => matchesQuery(item, query));

  useEffect(() => {
    const onHash = () => {
      setMobileOpen(false);
      setQuery("");
      setHash(window.location.hash || "#components");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (title) document.getElementById("content")?.focus({ preventScroll: true });
    document.title = title ? `${title} | SolvifAI UI` : "SolvifAI UI";
    window.scrollTo(0, 0);
  }, [hash, title]);

  let content = <Directory section={section} category={category} query={query} />;
  if (entry) content = <Detail key={entry.id} entry={entry} />;
  if (template) content = <TemplatePage key={template.href} template={template} />;
  if (hash === "#tokens") content = <Tokens />;
  if (hash === "#guidelines") content = <Guidelines />;
  if (hash === "#icons") content = <Icons sourceBase={repository + "/blob/main/src/ui"} />;

  return (
    <>
      <a
        className="skip-link"
        href="#content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        本文へ移動
      </a>
      <header className="site-header">
        <div className="header-start">
          <button
            className="mobile-menu"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "メニューを閉じる" : "メニューを開く"}
            aria-controls="catalog-sidebar"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <a className="brand-link" href="#components" aria-label="SolvifAI UI コンポーネント一覧" onClick={() => setMobileOpen(false)}>
            <img className="brand-mark" src={brandSymbolUrl} alt="" />
          </a>
        </div>
        <nav className="section-nav" aria-label="セクション">
          {sections.map(({ label, href }) => (
            <a key={href} href={href} aria-current={label === section ? "true" : undefined}
              onClick={() => { setMobileOpen(false); setQuery(""); }}>{label}</a>
          ))}
        </nav>
        <a className="github-link" href={repository} aria-label="GitHubリポジトリ">
          <Github size={18} aria-hidden="true" />

        </a>
      </header>
      {mobileOpen && <button className="sidebar-backdrop" aria-label="メニューを閉じる" onClick={() => setMobileOpen(false)} />}
      <aside id="catalog-sidebar" className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setMobileOpen(false);
            document.querySelector<HTMLButtonElement>(".mobile-menu")?.focus();
          }
        }}>
        <SearchInput className="sidebar-search" value={query} onChange={setQuery}
          ariaLabel={section + "を検索"} placeholder={section + "を検索"} />
        <nav aria-label={section + "の目次"}>
          <a href={directory.href} aria-current={isOverview ? "page" : undefined}
            onClick={() => { setMobileOpen(false); setQuery(""); }}>Overview</a>
          <SidebarLinks items={sidebarItems} hash={hash} searching={!!query.trim()}
            close={() => setMobileOpen(false)} />
          {!sidebarItems.length && <p role="status">一致する項目はありません。</p>}
        </nav>
      </aside>
      <main id="content" className="main" tabIndex={-1}>
        <div className="main-inner">
          {content}
          <footer className="site-footer">
            <span>SolvifAI UI</span>
            <a href={repository}>
              GitHubリポジトリ
              <ArrowRight size={15} />
            </a>
          </footer>
        </div>
      </main>
    </>
  );
}
