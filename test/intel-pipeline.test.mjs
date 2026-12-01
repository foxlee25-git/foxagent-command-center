import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DEDUP_RULES,
  DEFAULT_SCORING_RULES,
  defaultSources,
  reconcileSources,
  decodeEntities,
  parseRssItems,
  canonicalizeUrl,
  normalizeTitle,
  computeTitleSimilarity,
  isDuplicateIntel,
  scoreAndGradeItem,
  runIntelPipeline,
} from "../src/intel-pipeline.mjs";

test("decodeEntities decodes standard, numeric, and double-encoded HTML/XML entities", () => {
  assert.equal(decodeEntities("Here&apos;s why &amp; how"), "Here's why & how");
  assert.equal(decodeEntities("Here&amp;apos;s double encoded &#39;ok&#x27;"), "Here's double encoded 'ok'");
  assert.equal(decodeEntities("A&nbsp;&mdash;&nbsp;&quot;B&quot;"), 'A — "B"');
});

test("parseRssItems parses RSS 2.0 and Atom feeds and rejects HTML pages", () => {
  const rss = `<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item>
        <title><![CDATA[OpenAI launches GPT-6 &amp; Agent SDK]]></title>
        <link>https://openai.com/news/gpt6?utm_source=rss</link>
        <description><![CDATA[<p>Major &apos;breakthrough&apos; release.</p>]]></description>
        <pubDate>Sun, 29 Nov 2026 20:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;
  const items = parseRssItems(rss, 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "OpenAI launches GPT-6 & Agent SDK");
  assert.equal(items[0].summary, "Major 'breakthrough' release.");
  assert.ok(items[0].publishedAt);

  const atom = `<?xml version="1.0"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>Product Hunt Top Launch</title>
        <link rel="alternate" href="https://www.producthunt.com/posts/demo"/>
        <summary>New developer tool</summary>
        <updated>2026-11-29T21:00:00Z</updated>
      </entry>
    </feed>`;
  const atomItems = parseRssItems(atom, 5);
  assert.equal(atomItems.length, 1);
  assert.equal(atomItems[0].url, "https://www.producthunt.com/posts/demo");

  assert.throws(
    () => parseRssItems("<!DOCTYPE html><html><body>Access denied</body></html>"),
    /非 RSS\/Atom/
  );
});

test("canonicalizeUrl strips tracking parameters, protocol, www, and trailing slash", () => {
  const a = canonicalizeUrl("https://www.example.com/news/ai-boom/?utm_source=x&utm_medium=social&id=42");
  const b = canonicalizeUrl("http://example.com/news/ai-boom?id=42&fbclid=abc123");
  assert.equal(a, b);
  assert.equal(a, "example.com/news/ai-boom?id=42");
});

test("normalizeTitle ignores GitHub star count drift and punctuation", () => {
  const t1 = normalizeTitle("openclaw/openclaw (★395287)");
  const t2 = normalizeTitle("openclaw/openclaw (★398100)");
  assert.equal(t1, t2);
  assert.equal(t1, "openclaw openclaw");
});

test("isDuplicateIntel catches canonical URL, star-drift title, and cross-source fuzzy CJK/EN titles", () => {
  const now = Date.parse("2026-11-29T23:00:00Z");
  const existing = [
    {
      id: "intel_1",
      title: "openclaw/openclaw (★395287)",
      url: "https://github.com/openclaw/openclaw",
      createdAt: "2026-11-29T20:00:00Z",
    },
    {
      id: "intel_2",
      title: "英伟达发布新一代 AI 推理芯片，股价盘后暴涨 8%",
      url: "https://finance.example.com/nvda-chip",
      createdAt: "2026-11-29T21:00:00Z",
    },
  ];

  // Canonical URL match with tracking params
  const d1 = isDuplicateIntel(
    {
      title: "Different headline for same URL",
      url: "https://finance.example.com/nvda-chip/?utm_source=twitter",
    },
    existing,
    DEFAULT_DEDUP_RULES,
    now
  );
  assert.equal(d1.duplicate, true);
  assert.equal(d1.reason, "canonical_url");

  // Normalized title match despite star count change
  const d2 = isDuplicateIntel(
    {
      title: "openclaw/openclaw (★399999)",
      url: "https://mirror.example.com/openclaw",
    },
    existing,
    DEFAULT_DEDUP_RULES,
    now
  );
  assert.equal(d2.duplicate, true);
  assert.equal(d2.reason, "normalized_title");

  // Fuzzy CJK cross-source duplicate
  const d3 = isDuplicateIntel(
    {
      title: "快讯：英伟达发布新一代 AI 推理芯片，股价盘后暴涨",
      url: "https://other-news.example.com/post/999",
    },
    existing,
    DEFAULT_DEDUP_RULES,
    now
  );
  assert.equal(d3.duplicate, true);
  assert.match(d3.reason, /^fuzzy_title/);
  assert.ok(computeTitleSimilarity(existing[1].title, "快讯：英伟达发布新一代 AI 推理芯片，股价盘后暴涨") >= 0.72);

  // Distinct news should NOT be marked duplicate
  const d4 = isDuplicateIntel(
    {
      title: "PostgreSQL 19 introduces native vector partitioning",
      url: "https://postgresql.org/news/19",
    },
    existing,
    DEFAULT_DEDUP_RULES,
    now
  );
  assert.equal(d4.duplicate, false);
});

test("reconcileSources removes broken legacy feeds and ensures all 4 categories are covered", () => {
  const legacy = [
    {
      id: "src_rss_social",
      name: "36Kr",
      category: "social_trend",
      type: "rss",
      url: "https://36kr.com/feed",
      enabled: true,
    },
    {
      id: "src_custom",
      name: "My Custom Feed",
      category: "competitor",
      type: "rss",
      url: "https://my-custom.example.com/rss.xml",
      enabled: true,
    },
  ];
  const reconciled = reconcileSources(legacy);
  assert.equal(
    reconciled.some((s) => s.url === "https://36kr.com/feed"),
    false
  );
  assert.equal(
    reconciled.some((s) => s.id === "src_custom"),
    true
  );
  const categories = new Set(reconciled.map((s) => s.category));
  for (const cat of ["ai_tech", "social_trend", "finance", "competitor"]) {
    assert.equal(categories.has(cat), true, `Missing category: ${cat}`);
  }
  assert.ok(defaultSources().length >= 10);
});

test("scoreAndGradeItem promotes fresh high-signal news to hot urgency", () => {
  const now = Date.parse("2026-11-29T23:00:00Z");
  const hotItem = scoreAndGradeItem(
    {
      title: "OpenAI launches open-source GPT reasoning Agent SDK breakthrough",
      category: "ai_tech",
      summary: "Major release with MCP support and top benchmark score.",
      baseScore: 48,
      publishedAt: "2026-11-29T22:00:00Z",
    },
    DEFAULT_SCORING_RULES,
    now
  );
  assert.equal(hotItem.urgency, "hot");
  assert.ok(hotItem.heatScore >= 70);

  const staleItem = scoreAndGradeItem(
    {
      title: "Routine weekly maintenance notice",
      category: "competitor",
      summary: "Minor housekeeping update.",
      baseScore: 34,
      publishedAt: "2026-11-20T10:00:00Z",
    },
    DEFAULT_SCORING_RULES,
    now
  );
  assert.equal(staleItem.urgency, "normal");
});

test("runIntelPipeline executes concurrently, isolates source errors, deduplicates, and filters by urgency", async () => {
  const now = Date.parse("2026-11-29T23:00:00Z");
  const mockSources = [
    {
      id: "src_v2ex_hot",
      name: "V2EX 热议",
      category: "social_trend",
      type: "v2ex_hot",
      url: "https://mock.local/v2ex",
      enabled: true,
    },
    {
      id: "src_finance_ok",
      name: "CNBC 财经",
      category: "finance",
      type: "rss",
      url: "https://mock.local/cnbc",
      enabled: true,
    },
    {
      id: "src_broken",
      name: "Broken Source",
      category: "competitor",
      type: "rss",
      url: "https://mock.local/broken",
      enabled: true,
    },
  ];

  const mockFetch = async (url) => {
    if (url.includes("/v2ex")) {
      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            id: 1,
            title: "重磅开源 AI Agent 工具刷屏社区热议",
            url: "https://v2ex.com/t/1",
            replies: 85,
            node: { title: "程序员" },
            last_touched: Math.floor((now - 1800 * 1000) / 1000),
          },
          {
            id: 2,
            title: "广告推广：点击领优惠券",
            url: "https://v2ex.com/t/2",
            replies: 99,
            node: { title: "推广" },
            last_touched: Math.floor(now / 1000),
          },
        ],
      };
    }
    if (url.includes("/cnbc")) {
      return {
        ok: true,
        status: 200,
        text: async () => `<?xml version="1.0"?><rss version="2.0"><channel>
          <item>
            <title>Fed rate cut surge lifts Nvidia semiconductor chip stocks to record</title>
            <link>https://cnbc.com/2026/nvda-record?utm_source=feed</link>
            <description>Breaking earnings and tariff news</description>
            <pubDate>Sun, 29 Nov 2026 22:15:00 GMT</pubDate>
          </item>
          <item>
            <title>Fed rate cut surge lifts Nvidia semiconductor chip stocks to record</title>
            <link>https://cnbc.com/2026/nvda-record</link>
            <description>Duplicate entry</description>
            <pubDate>Sun, 29 Nov 2026 22:15:00 GMT</pubDate>
          </item>
        </channel></rss>`,
      };
    }
    return {
      ok: false,
      status: 503,
      text: async () => "Service Unavailable",
    };
  };

  const res = await runIntelPipeline({
    sources: mockSources,
    existingIntel: [],
    minUrgency: "hot",
    maxPerCategory: 5,
    maxTotal: 10,
    fetchImpl: mockFetch,
    nowMs: now,
  });

  assert.equal(res.checkedSources, 3);
  assert.equal(res.errors.length, 1);
  assert.equal(res.noiseFiltered, 1);
  assert.equal(res.dedupSkipped, 1);
  assert.equal(res.addedCount, 2);
  assert.equal(res.hotCount, 2);
  assert.ok(res.addedItems.every((i) => i.urgency === "hot"));
});
