# Long Wang 的个人主页

[访问主页](https://indreamsafish.github.io/) · [打开主页源码](index.html)

## 更新资料

直接编辑 `index.html`。中文写在标签之间，英文写在同一标签的 `data-en` 属性里。保存后，用浏览器打开这个文件就能预览，无需构建。

| 想改什么 | 在文件中搜索 | 怎么改 |
| --- | --- | --- |
| 签名 | `class="signature"` | 修改中文和 `data-en` 中的英文即可。[书写动画](assets/signature.js) 中未设置笔画的字会依次淡入。打开主页会播放一次，点击左上角的“个人主页”可重播。调大脚本中的 `speed` 可以加快书写。开启“减少动态效果”时直接显示全文。 |
| 学校、专业、年级和城市 | `id="contact"` | 修改中英文。学校的中文网址在 `href`，英文网址在 `data-href-en`。 |
| 联系方式 | `id="email"` 或 `class="handle"` | 同步更新链接地址和显示文字。 |
| 研究方向 | `id="research"` | 复制完整的 `<li class="topic">` 区块，修改中英文和图标。 |
| 实习 | `id="experience"` | 复制一个完整的 `<article>…</article>`，把最新经历放在前面。 |
| 荣誉 | `id="honors"` | 复制一个完整的 `<li class="entry">`，更新奖项和时间。带详情页的奖项参考美赛一行，同步修改 `href`、`aria-label`、`data-label` 和 `datetime`。 |
| [2026 美赛详情](icm-2026/index.html) | `icm-2026/index.html` | 赛题、方案、获奖情况分别在 `problem`、`solution`、`results` 三段。仅详情页使用的样式在 [project.css](icm-2026/project.css)。 |
| 技能和爱好 | `id="skills"` 或 `id="hobbies"` | 每个技能占一个 `<li>`。爱好文字在 `data-en` 所在的 `<span>` 中。 |

学校、年级或研究方向变动时，也检查文件开头的 `description` 和 `og:description`，这两项会用于链接摘要。

## 新增栏目

在 `id="navigation"` 内加一个链接，按正文顺序排列。链接的 `href` 应对应新栏目的唯一 `id`。例如，下面的链接可以和新的项目栏目配对。

```html
<a href="#projects" data-en="Projects">项目</a>
```

把对应的 `section` 放到正文中，例如放在 `id="honors"` 所在的整段之后、`class="interests"` 之前。导航高亮和滚动动效会自动识别。

```html
<section id="projects" class="block" aria-labelledby="projects-title">
  <h2 class="section-title" id="projects-title" data-en="Projects">项目</h2>
  <article class="entry panel">
    <div class="entry-content">
      <h3 data-en="Project name">项目名</h3>
      <p data-en="A short description.">项目简介。</p>
    </div>
  </article>
</section>
```

## 预览与发布

- 分别检查中英文、浅色和深色模式，再缩窄窗口确认文字没有被截断。将修改推送到 `main` 后，GitHub Pages 会自动发布。
- 中文字号集中在 [样式表](assets/style.css) 的“中文正文与签名”区块。语言、主题、菜单、复制邮箱和滚动效果在 [交互脚本](assets/site.js) 中。修改共享样式或脚本后，同时更新主页和详情页引用的 `?v=` 版本号。
- 美赛原题和获奖报告链接到 COMAP 官网。论文全文在 `icm-2026/paper.pdf`。证书只发布已遮住队友和指导老师姓名的 `icm-2026/certificate.png`，保留原件在仓库外。
- 网页优先使用系统楷体。`assets/wenkai-zh.woff` 是为缺少楷体的设备保留的精简字库。新增的字如果在手机上显示成其他字体，可用下面的方法补齐。

<details>
<summary>可选 · 更新备用字库</summary>

将 [霞鹜文楷](https://github.com/lxgw/LxgwWenKai) 的 `LXGWWenKai-Regular.ttf` 放到仓库的上一级目录。在装有 FontTools 的 Python 环境中，从仓库根目录运行以下代码。它会读取主页、详情页和脚本中的中文。

```python
from pathlib import Path
import re
from fontTools import subset

sources = [*Path(".").rglob("*.html"), Path("assets/site.js")]
text = "".join(path.read_text(encoding="utf-8") for path in sources)
chars = sorted(set(re.findall(r"[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff01-\uff60]", text)))
subset.main(["../LXGWWenKai-Regular.ttf", "--text=" + "".join(chars),
             "--flavor=woff", "--no-hinting", "--layout-features=",
             "--name-IDs+=13,14", "--output-file=assets/wenkai-zh.woff"])
```

仅提交网页字库和对应的 [字体许可](assets/OFL-WenKai.txt)。更新字库时可以给样式表中的字库地址加版本号，并同步递增样式表版本。

</details>
