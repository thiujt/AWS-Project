"""Build a bilingual FCAJ report with the pinned template and CloudFront-compatible links."""
import argparse
from pathlib import Path
import posixpath
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit, urlunsplit

TEMPLATE_REF = "c49d6013b9339beee033cfb09bf97e6690180511"
HERE = Path(__file__).resolve().parent


def add_week_scaffold(content):
    for week in range(1, 13):
        section = content / "1-Worklog" / f"1.{week}-Week{week}"
        section.mkdir(exist_ok=True)
        for suffix, title, detail, headings in [
            ("", f"Week {week}", "Add your verified entries for this week.", "Date | Work completed | Result | Reference"),
            (".vi", f"Tuần {week}", "Điền các mục đã đối chiếu trong tuần này.", "Ngày | Công việc | Kết quả | Tham khảo"),
        ]:
            page = section / f"_index{suffix}.md"
            if not page.exists():
                page.write_text(
                    f'---\ntitle: "{title}"\nweight: {week}\n---\n\n{detail}\n\n'
                    f"| {headings} |\n|---|---|---|---|\n| | | | |\n",
                    encoding="utf-8",
                )


def build(template, hugo, base_url, output):
    ref = subprocess.check_output(
        ["git", "-c", f"safe.directory={template.as_posix()}", "-C", str(template), "rev-parse", "HEAD"],
        text=True,
    ).strip()
    if ref != TEMPLATE_REF:
        raise ValueError(f"Expected FCAJ template commit {TEMPLATE_REF}, received {ref}")
    if output.exists():
        raise FileExistsError(f"Use a new output directory: {output}")
    base = urlsplit(base_url)
    prefix = base.path
    if not prefix.endswith("/") or not base.netloc or base.scheme not in ("https", "http"):
        raise ValueError("The base URL must be absolute and end with a slash")

    with TemporaryDirectory(ignore_cleanup_errors=True) as temporary:
        source = Path(temporary)
        shutil.copytree(HERE / "content", source / "content")
        add_week_scaffold(source / "content")
        shutil.copytree(HERE / "static", source / "static")
        shutil.copytree(template / "themes/hugo-theme-learn", source / "themes/hugo-theme-learn")
        shutil.copyfile(template / "static/css/theme-workshop.css", source / "static/css/theme-workshop.css")
        shutil.copyfile(template / "themes/hugo-theme-learn/LICENSE.md", source / "static/theme-license.txt")
        shutil.copyfile(HERE / "hugo.toml", source / "hugo.toml")
        partials = source / "layouts/partials"
        partials.mkdir(parents=True)
        logo = (template / "layouts/partials/logo.html").read_text(encoding="utf-8")
        (partials / "logo.html").write_text(logo.replace('href="/"', 'href="{{ .Site.Home.RelPermalink }}"'), encoding="utf-8")
        (partials / "menu-footer.html").write_text(
            '<p><a href="https://workshop-sample.awsfcaj.com/">FCAJ</a> · Try Catch Finally</p>', encoding="utf-8"
        )
        with (source / "static/css/chroma.css").open("wb") as file:
            subprocess.run([hugo, "gen", "chromastyles", "--style=github"], stdout=file, check=True)
        subprocess.run([hugo, "--source", str(source), "--baseURL", base_url, "--destination", str(output), "--noBuildLock"], check=True)

    local_paths = {p.relative_to(output).as_posix() for p in output.rglob("*") if p.is_file()}
    used = set()
    for page in sorted(output.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        # Theme navigation remains intact. Use local event handlers compatible with the site's CSP.
        html = re.sub(r"<script\b[^>]*>.*?</script>", "", html, flags=re.S)
        html = re.sub(r"<style\b[^>]*>.*?</style>", "", html, flags=re.S)
        html = re.sub(r'\s+(?:style|onchange)="[^"]*"', "", html)
        html = re.sub(r'^[ \t]*<link[^>\n]+(?:mermaid/mermaid\.css|perfect-scrollbar\.min\.css|auto-complete\.css|atom-one-dark-reasonable\.css|featherlight\.min\.css)[^>\n]+>\n?', "", html, flags=re.M)
        if "</head>" in html and "<body " in html:
            html = html.replace("</head>", f'<link rel="stylesheet" href="{prefix}css/chroma.css">\n'
                                f'<link rel="stylesheet" href="{prefix}css/fcaj-report.css">\n'
                                f'<script src="{prefix}js/fcaj-report.js" defer></script>\n</head>')
            vietnamese = page.relative_to(output).parts[0] == "vi"
            button_text = "Mục lục" if vietnamese else "Contents"
            html = html.replace('<div class="padding highlightable">', '<div class="padding highlightable">'
                                f'<button type="button" id="report-menu" aria-controls="sidebar" aria-expanded="false">{button_text}</button>')
            html = html.replace('id="sidebar-toggle-span"', 'id="sidebar-toggle-span" hidden')
            html = html.replace('<select id="select-language">', '<select id="select-language" aria-label="Language / Ngôn ngữ">')
            html = re.sub(r'(<table\b[^>]*>.*?</table>)', r'<div class="table-wrapper">\1</div>', html, flags=re.S)
            html = html.replace("</head>", '<meta name="robots" content="noindex">\n</head>')

        def mapped(url):
            destination = urlsplit(url)
            path = destination.path
            if destination.netloc and destination.netloc != base.netloc:
                return url
            if path.startswith("/images/5-Workshop/") or path.startswith("/css/theme-workshop.css"):
                path = prefix + path[1:]
            if not path.startswith(prefix):
                return url
            relative = path[len(prefix):]
            for candidate in (relative, relative.rstrip("/") + "/index.html" if relative else "index.html"):
                if candidate in local_paths:
                    used.add(candidate)
                    return urlunsplit((destination.scheme, destination.netloc, prefix + candidate, destination.query, destination.fragment))
            raise ValueError(f"Broken report link {url} on {page.relative_to(output)}")

        def rewrite(match):
            return f'{match[1]}={match[2]}{mapped(match[3])}{match[2]}'

        html = re.sub(r'''(\b(?:href|src|value))=(["'])([^"']*)\2''', rewrite, html)
        html = re.sub(r'(?i)(url=)(https?://[^" ]+)', lambda m: m[1] + mapped(m[2]), html)
        page.write_text(html, encoding="utf-8")

    pending_css = sorted(p for p in used if p.endswith(".css"))
    while pending_css:
        stylesheet = pending_css.pop()
        css = (output / stylesheet).read_text(encoding="utf-8")
        for url in re.findall(r"""(?:url\(\s*|@import\s+)['"]?([^'")\s;]+)""", css):
            dependency = urlsplit(url)
            if dependency.scheme or dependency.netloc or not dependency.path:
                continue
            local = posixpath.normpath(posixpath.join(posixpath.dirname(stylesheet), dependency.path))
            if local not in local_paths:
                raise ValueError(f"Broken stylesheet dependency {url} in {stylesheet}")
            if local not in used:
                used.add(local)
                if local.endswith(".css"):
                    pending_css.append(local)
    allowed = used | {p for p in local_paths if p.endswith("/index.html")}
    allowed |= {"index.html", "theme-license.txt"}
    for page in output.rglob("*.html"):
        if re.search(r"<script(?! src=)|\sonchange=", page.read_text(encoding="utf-8")):
            raise ValueError(f"Unexpected inline script in {page}")
    # Publish only the pages and their verified dependencies, excluding the template's unused sample assets.
    (output / "manifest.txt").write_text("\n".join(sorted(allowed)) + "\n", encoding="utf-8")
    print(f"Wrote manifest.txt with {len(allowed)} files")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--template", required=True, type=Path)
    parser.add_argument("--hugo", default="hugo")
    parser.add_argument("--base-url", default="https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/")
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    build(args.template.resolve(), args.hugo, args.base_url, args.output.resolve())
