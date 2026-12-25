"""运行 python build.py，在 index.html 旁生成可独立打开的滕王阁序.html。"""

import base64
import re
from pathlib import Path
from tempfile import NamedTemporaryFile


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "滕王阁序.html"
MIME = {".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png"}


def read(path):
    return (ROOT / path).read_text(encoding="utf-8-sig")


def inline_asset(match):
    path = ROOT / match["file"]
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    quote = match["quote"]
    return f"{quote}data:{MIME[path.suffix]};base64,{encoded}{quote}"


def inline_script(match):
    # 保留各脚本的执行顺序和语句边界，避免源码字符串中的结束标签截断页面。
    code = re.sub(r"</script", r"<\\/script", read(match["file"]), flags=re.I)
    return f"<script>\n{code}\n</script>"


def build():
    html = read("index.html")
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    license_text = read("vendor/LICENSE.txt")
    html = html.replace("</head>", f"<!--\n{license_text}\n-->\n  </head>")
    html = re.sub(
        r'<link rel="stylesheet" href="([^"]+)"\s*/?>',
        lambda m: "<style>\n" + read(m[1]) + "\n</style>",
        html,
    )
    # 图片和朗读的路径均在 index.html 中声明，包括仅听读模式的背景。
    html = re.sub(
        r"""(?P<quote>['"])(?P<file>\./assets/[^'"]+\.(?:webp|png|mp3|svg))(?P=quote)""",
        inline_asset,
        html,
    )
    html = re.sub(r'<script defer src="(?P<file>[^"]+)"></script>', inline_script, html)
    if re.search(r"""(?:src|href)=["'](?!data:|#)|\./(?:assets|src|textures|vendor)/""", html):
        raise ValueError("仍有外部资源引用，请检查 index.html 和资源路径。")

    # 打包中断时，保留上一次成功生成的文件。
    f = NamedTemporaryFile(dir=ROOT, delete=False)
    temp = Path(f.name)
    try:
        with f:
            f.write(html.encode("utf-8"))
        temp.replace(OUTPUT)
    finally:
        temp.unlink(missing_ok=True)
    print(f"已生成 {OUTPUT.name}  {OUTPUT.stat().st_size / 1_000_000:.1f} MB")


if __name__ == "__main__":
    build()
