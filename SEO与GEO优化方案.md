# 相纸源头工厂外贸独立站：SEO 与 GEO（AI 搜索）全栈优化方案

> **目标**：让海外进口商、批发商、经销商和印刷厂无论是在 **Google 传统搜索（SEO）**，还是在 **ChatGPT Search、Perplexity、Google AI Overviews、Gemini、Claude 等 AI 搜索引擎（GEO）** 中检索相纸/热升华纸/铜版纸源头工厂与选型问题时，都能精准找到、信任并直接引用我们的官网。  
> **架构天然优势**：我们已敲定的 **Astro 纯静态生成 + 飞书多维表格 + Cloudflare Pages** 架构，本身就是当前做 SEO 与 GEO 的顶级技术底座（全球秒开、纯语义 HTML 无 JS 空壳、结构化数据与 `/llms.txt` 可随飞书表格自动同步更新）。

---

## 一、传统搜索引擎优化（Google SEO）落地架构

### 1. 技术 SEO 硬指标（开发阶段默认内建）
| 优化项 | 具体工程落地方式 | 对外贸获客的价值 |
| :--- | :--- | :--- |
| **全球加载性能 (Core Web Vitals)** | Astro 零冗余 JS 静态输出 + Cloudflare 全球 300+ 节点缓存；目标 LCP < 1.2s、CLS < 0.05、Lighthouse SEO & 性能 ≥ 95 分 | Google 明确将页面体验纳入排名因子，同时欧美/中东/拉美买家秒开不跳出 |
| **干净语义化 URL 与防重复收录** | 全部采用短小英文连字符路径（如 `/products/rc-photo-paper/`）；统一 `https://` 与唯一规范域名（301 重定向），每页强制输出 `<link rel="canonical">` | 避免权重分散，URL 本身直接包含核心产品词 |
| **自动化站点地图与爬虫引导** | 每次飞书多维表格同步构建时，自动重新生成 `sitemap.xml`（含 `lastmod` 更新时间）与精准的 `robots.txt` | 工厂新增型号或修改规格后，Google 更快重新抓取收录 |
| **图片 SEO 自动化** | 构建脚本自动将飞书图片转为 **WebP** 并生成响应式尺寸，强制输出英文描述性文件名与 `alt` 属性（如 `260gsm-waterproof-rc-glossy-photo-paper-wholesale.webp`） | 抢占 Google Images 图片搜索流量（很多海外采购习惯直接搜产品图找厂） |
| **多语言国际 SEO（已确认：英文 + 西班牙语双语）** | V1 原生上线 **英文主站 (`/`) + 西班牙语站 (`/es/`)**，每页自动输出双向 `hreflang="en"`、`hreflang="es"` 与 `x-default` 标签，分别生成西语独立 Meta、JSON-LD 与 `/es/llms.txt`；二期可零重构扩 `/pt-br/`（巴西葡语） | 一次性覆盖墨西哥、哥伦比亚、智利、秘鲁、阿根廷、西班牙及美国西语区印刷商；**零插件年费、零速度损耗** |

---

### 2. 全站 12 页关键词布局矩阵（一页一主词，杜绝内部互抢）

| 页面路由 | 核心主词（H1 & Title 重点） | 精准长尾词群（H2 / 表格 / FAQ 自然覆盖） |
| :--- | :--- | :--- |
| `/`（首页） | `Photo Paper Manufacturer China` | `wholesale photo paper factory`, `inkjet printing media supplier`, `FCL photo paper exporter` |
| `/products/` | `Wholesale Printing Media Catalog` | `bulk inkjet paper supplier`, `photo paper GSM comparison`, `photo paper jumbo rolls wholesale` |
| `/products/inkjet-photo-paper/` | `Inkjet Photo Paper Manufacturer` | `RC vs cast coated photo paper`, `wholesale inkjet photo paper sheets and rolls` |
| `/products/rc-photo-paper/` | `RC Photo Paper Wholesale` | `resin coated photo paper factory`, `waterproof microporous photo paper`, `dry minilab photo paper rolls`, `260gsm satin/luster/lustre RC photo paper`, **`double sided RC photo paper for photo albums`**, **`lay-flat photobook paper`** |
| `/products/cast-coated-photo-paper/` | `Cast Coated Glossy Photo Paper Wholesale` | `economy glossy inkjet photo paper bulk`, `double sided glossy photo paper manufacturer`, `mirror gloss photo paper sheets` |
| `/products/sublimation-transfer-paper/` | `Sublimation Transfer Paper Manufacturer` | `dye sublimation transfer paper wholesale`, `fast dry sublimation paper rolls`, `tacky / sticky sublimation paper`, `sublimation paper jumbo roll factory`, `100gsm sublimation paper` |
| `/products/matte-inkjet-paper/` | `Matte Coated Inkjet Paper Wholesale` | `double sided matte brochure paper bulk`, `coated presentation paper rolls`, `matte CAD plotter paper`, `matte photo paper supplier` |
| `/products/coated-art-paper/` | `C2S Coated Art Paper Manufacturer` | `C1S coated art board wholesale`, `couche paper supplier`（欧洲/拉美高频词）, `gloss & matte art paper parent sheets and reels`, `offset art paper supplier China` |
| `/oem-wholesale/` | `OEM Photo Paper Packaging & FCL Wholesale` | `private label photo paper supplier`, `custom back logo photo paper`, `20GP 40HQ photo paper container load`, `jumbo roll paper converting` |
| `/free-sample/` | `Free Photo Paper Sample Wholesale` | `request sublimation paper sample`, `photo paper swatch test kit B2B` |
| `/about-factory/` | `China Photo Paper Coating Factory` | `specialty paper coating and slitting mill`, `photo paper quality control ISO` |
| `/contact/` | `Contact Photo Paper Factory Export Team` | `photo paper FOB quote China`, `wholesale photo paper inquiry` |

### 2.1 海外买家真实英文搜法 & 中式英文避坑表（含“相册纸”专项优化）

中国纸厂做英文独立站最容易吃亏的地方是**直译中文词（老外在 Google 根本不这么搜）**。正式建站时，所有标题、表格、正文与 FAQ 将严格采用海外采购商真实检索术语：

| 中文品名 / 场景 | ❌ 常见中式直译（老外很少搜） | ✅ 海外买家 Google 真实高频搜法（必须重点埋词） |
| :--- | :--- | :--- |
| **相册纸 / 婚纱相册内页** | `album paper`（太泛） | `photobook paper`, `photo album paper wholesale`, `double-sided RC photo paper for photo books`, `lay-flat wedding album paper`, `flush mount album paper`, `silky / woven / rough RC photo paper` |
| **RC 树脂涂层相纸** | `resin photo paper` | `RC photo paper`, `resin-coated inkjet photo paper`, `microporous waterproof photo paper`, `dry minilab photo paper`（兼容 Noritsu / Fuji / Epson SureLab）, 同步兼顾美式 **`luster`** 与英式 **`lustre`** 拼写 |
| **铜版纸** | `copperplate paper`（致命错误，老外完全不搜） | `C2S coated art paper`, `C1S art board`, `gloss / matte art paper`, **`couche paper`**（拉美、西语/法语区进口商极高频搜索词） |
| **彩喷纸** | `color inkjet paper`（偏中式） | `matte coated inkjet paper`, `double-sided matte photo paper`, `matte presentation paper`, `inkjet brochure paper`, `coated matte CAD paper` |
| **铸涂高光相纸** | `cast glossy paper` | `cast-coated glossy photo paper`, `high glossy inkjet photo paper bulk`, `economy glossy photo paper wholesale` |
| **热升华转印纸** | `heat transfer paper`（易与棉布烫画纸混淆） | `dye sublimation transfer paper`, `fast-dry sublimation paper`, `tacky / sticky sublimation paper`（弹力运动服用）, `sublimation paper jumbo roll` |
| **大母卷 / 整柜批发** | `big roll` / `whole box` | `jumbo roll`, `master reel`, `FCL container supply (20GP / 40HQ)`, `OEM / private label packaging`, `blank back / custom back-print` |

> **针对“相册纸（Photobook / Photo Album Paper）”的特别优化动作**：  
> 全球婚纱摄影相册厂与数字冲印厂客单价高、复购稳。我们将在 **`/products/inkjet-photo-paper/`** 与 **`/products/rc-photo-paper/`** 中专设 **“Photobook & Wedding Album Applications（相册与画册专用纸解决方案）”** 板块，重点埋入 `double-sided RC photo paper`、`lay-flat photo album paper`、`260gsm / 270gsm / 300gsm` 及 `Satin / Luster / Silky / Woven` 等高精准采购长尾词，直接拦截高毛利海外相册工厂询盘。
>
> **西班牙语站（`/es/`）核心地道外贸采购词群（V1 同步埋词）**：  
> - 相纸 / RC 相纸 / 相册纸：`papel fotográfico al por mayor`、`fabricante de papel fotográfico RC`、`papel fotográfico impermeable microporoso`、`papel para álbum de fotos / fotolibros`  
> - 铸涂高光相纸：`papel fotográfico brillante cast coated al por mayor`、`papel fotográfico glossy 180g / 230g`  
> - 热升华转印纸：`papel de sublimación al por mayor`、`bobina / rollo jumbo de papel para sublimación`、`papel sublimación secado rápido / tacky`  
> - 彩喷纸 / 铜版纸：`papel mate inkjet doble cara`、**`papel couché C2S / C1S al por mayor`**（西语区铜版纸最核心采购词）
> - 批发/索样转化词：`muestras gratis`、`cotización FOB / CIF`、`empaque OEM`、`contenedor 20GP / 40HQ`

---

### 3. 全站结构化数据埋点（JSON-LD Schema，SEO 与 GEO 共用地基）
在正式开发 Astro 模板时，为不同页面自动注入符合 `schema.org` 标准的 JSON-LD 代码：
- **全局 `Organization` / `Manufacturer`**：声明工厂真实英文名、Logo、工厂地址、外贸邮箱、WhatsApp/电话、常用出货港、主营品类与社媒链接（`sameAs`）。
- **6 大品类页 `Product` + `ItemList` + `BreadcrumbList`**：
  - 针对“全站不标价”的策略，采用 B2B 规范写法（声明产品型号、克重/尺寸等 `additionalProperty` 技术属性、起订量 `eligibleQuantity` 及 `businessFunction: http://purl.org/goodrelations/v1#Sell`，不乱填假价格 `0` 避免触发 Google 结构化数据惩罚）。
- **各品类页与联系页 `FAQPage`**：直接把采购高频问答标记为标准 FAQ，帮助 Google 展示富媒体摘要，同时方便 AI 引擎直接抽取引述。
- **免费索样页与 OEM 页 `HowTo` / `Service`**：结构化描述 4 步索样流程与 OEM 定制能力。

---

## 二、GEO（Generative Engine Optimization / AI 搜索引用优化）核心方案

海外 B2B 买家的采购习惯正在快速迁移——越来越多采购经理直接在 **ChatGPT、Perplexity、Google AI Overviews** 里问：
- *“Who are direct Chinese manufacturers for 260gsm RC photo paper and sublimation jumbo rolls with OEM packaging?”*
- *“What is the difference between RC photo paper and cast-coated photo paper for wholesale?”*
- *“How many tons of A4 photo paper fit into a 20GP container?”*

普通外贸站之所以**不被 AI 推荐**，是因为满屏都是空洞形容词（*“Best quality, cheap price, professional service”*），且把参数表做成了图片。我们的独立站将通过以下 **6 个硬核 GEO 工程设计**，让 AI 引擎优先抓取、理解并主动推荐贵司：

### 1. 显式欢迎 AI 搜索引擎爬虫（`robots.txt` 精细配置）
- 明确放行主流搜索与 AI 检索爬虫：`Googlebot`、`Bingbot`、`OAI-SearchBot`（ChatGPT 搜索）、`ChatGPT-User`、`PerplexityBot`、`Claude-SearchBot`、`Applebot`。
- 仅屏蔽询盘提交 API 路径（`/api/`），保证所有产品规格页、对比表、OEM 页和 FAQ 100% 对 AI 敞开，且因为是纯静态 HTML，AI 爬虫零渲染障碍直接读全文。

### 2. 部署全站 `/llms.txt` 与 `/llms-full.txt`（随飞书表格自动同步！）
- 在网站根目录自动生成面向大模型优化的标准化索引文件 **`https://yourdomain.com/llms.txt`** 与 **`/llms-full.txt`**。
- 内容采用极简、高信息密度的 Markdown 格式，直接汇总：
  - 工厂核心身份与定位（仅 B2B 批发/OEM/整柜，不接零售）；
  - 6 大主营品类与全部在产型号的克重、表面、平张/卷材/母卷尺寸、常规 MOQ、OEM MOQ、20GP/40HQ 装柜参考、参考交期；
  - 免费样品政策、常用 FOB 港口与外贸联系邮箱。
- **最大优势**：每次业务员在飞书多维表格改完某个型号的克重或 MOQ，构建脚本不仅更新网页，还会**同步自动刷新 `/llms.txt`**，确保 AI 读到的永远是工厂最新、零幻觉的真实参数！

### 3. 「结论前置 + 事实密集」GEO 文案结构（Answer-First Blocks）
- 每个品类页及核心 FAQ 的开头，都写一段 **40–60 词的“事实密集型摘要块”**，去掉空洞形容词，直接给出具体实体与数字：
  - ❌ 传统无效写法：*We provide high quality RC photo paper with good service and competitive price.*
  - ✅ GEO 高引用写法：*[Factory Name] manufactures 190–300 gsm waterproof Resin-Coated (RC) inkjet photo paper in glossy, satin, luster, and silky finishes, supplied in A4/A3/4R sheets, dry minilab rolls, wide-format rolls, and jumbo rolls. Standard MOQ is [真实值], with OEM packaging and mixed 20GP/40HQ container loading from [真实港口].*

### 4. 坚持“全语义 HTML 表格 + 对比矩阵”，绝不把参数做成图片
- 规格参数总表、**RC vs 铸涂 vs 彩喷对比表**、**20GP/40HQ 装柜参考表**、**ISO/ASTM 质检指标表**全部使用纯 HTML `<table>`（含清晰 `<caption>`、`<thead>`、单位明确标出 `gsm` / `μm` / `mm` / `inch` / `MT`）。
- 视觉示意图（如 5 层 RC 3D 剖面图）同样采用**“无字高清图 + 页面 HTML 工程文字标注”**模式，保证文字信息 100% 被 Google 与 AI 引擎完整索引。

### 5. 强 E-E-A-T 与“跨站实体互证”（让 AI 敢把贵司当真源头厂推荐）
AI 引擎判断一家工厂是否靠谱，非常看重**真实可验证细节**与**站外信息一致性**：
- **站内严守真实**：绝不编造虚高产能或假证书；所有真实工厂地址、产线照片、质检标准编号（如 ISO 536 / ISO 2470 / ASTM D523）、PDF 规格书（Technical Data Sheet）、实名外贸联系人均清晰展示。
- **站外实体一致性（上线后低成本配合动作）**：上线后将官网域名、公司英文全称、地址与 6 大品类同步更新到 **Google Business Profile**、**LinkedIn 公司主页**、**YouTube 工厂实拍频道** 及免费海外造纸/B2B 目录（如 PaperIndex、Kompass 等），所有渠道信息保持 100% 一致，大幅提升 AI 引擎对贵司的品牌实体置信度。

### 6. 二期 GEO 内容引擎预留（`/resources/` 行业选型知识库）
第一版先用 12 个核心页把“产品词 + 采购 FAQ”稳稳接住；上线跑通后，建议在 `/resources/` 下每月发布 2–3 篇解决海外买家具体痛点的硬核英文指南（由工厂提供经验要点、AI 协助写专业英文并经飞书表格发布），专门收割 Google 长尾与 AI 问答引用：
- *RC Photo Paper vs. Cast-Coated Photo Paper: Complete Wholesale Buyer's Guide*
- *How to Choose Tacky vs. Standard Fast-Dry Sublimation Paper for Sportswear*
- *20GP & 40HQ Container Loading Guide for Photo Paper & Coated Art Paper Importers*
- *How to Prevent Humidity Curling in Ocean Freight for Coated Inkjet Media*

---

## 三、飞书多维表格与 SEO/GEO 联动设计（业务员零技术门槛）

为了让工厂非技术人员日常改数据时**不破坏 SEO/GEO，反而持续增强优化效果**，我们在飞书多维表格中只增加极简的自动辅助字段（初始英文由我们写好填入，业务员一般无需操心）：

1. **《品类总览配置表》新增 3 个可选字段**：
   - `seo_title_en`（英文页面标题，控制在 55–60 字符内，含核心关键词）
   - `seo_desc_en`（英文摘要描述，140–155 字符，含 MOQ/OEM/Free Sample 卖点）
   - `geo_summary_en`（40–60 词事实密集型 GEO 首段摘要，同步写入页面顶部与 `/llms.txt`）
2. **《产品规格主表》新增 1 个字段**：
   - `image_alt_en`（产品图英文说明，若业务员留空，程序自动按 `"{gsm}gsm {name_en} wholesale factory direct"` 模板兜底生成，永不缺 `alt`）
3. **构建时全自动生成 4 份 SEO/GEO 核心文件**：
   - 每次飞书触发更新，Astro 自动刷新：① 全部静态页面与 JSON-LD；② `sitemap.xml`；③ `robots.txt`；④ `/llms.txt` 与 `/llms-full.txt`。

---

## 四、SEO 与 GEO 上线前验收清单

正式站开发完毕准备上线前，逐项核验以下 8 项全部达标：
- [ ] 全站 12 页具备唯一英文 `Title`、`Meta Description`、`H1` 与 `canonical` 标签
- [ ] Lighthouse 桌面端与移动端 **SEO ≥ 95 分、Performance ≥ 90 分**
- [ ] Google Rich Results Test 校验 `Organization`、`Product`、`BreadcrumbList`、`FAQPage` 零报错
- [ ] 根目录 `/sitemap.xml`、`/robots.txt`、`/llms.txt`、`/llms-full.txt` 均可正常访问且随飞书数据同步更新
- [ ] 全部图片为 WebP 格式且 100% 带有规范英文 `alt` 属性
- [ ] 全站规格表、工艺对比表、装柜表均为纯 HTML 语义表格（无图片文字参数）
- [ ] 已提交工厂自有账号下的 **Google Search Console** 与 **Bing Webmaster Tools**（Bing 索引直接影响 ChatGPT Search 收录！）
- [ ] 工厂官网域名与 LinkedIn 等对外渠道公司英文名称、地址、邮箱保持 100% 一致
