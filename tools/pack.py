"""Packs the built page, the read-me, the result, the examples, the test reports and the committed sources into a ZIP.

Usage: python3 tools/pack.py <folder for the ZIP> <folder with the test reports>
"""
import io, json, pathlib, subprocess, sys, zipfile

root = pathlib.Path(__file__).resolve().parent.parent
git = lambda *a: subprocess.run(["git", "-C", str(root), *a], check=True, capture_output=True).stdout
subprocess.run(["node", str(root / "tools/example.js")], check=True)
subprocess.run(["node", str(root / "tools/build.js")], check=True)
if git("status", "--porcelain").strip():
    sys.exit("Commit first: the ZIP holds committed sources only, and the examples have to be the ones that the program writes.")

version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
top, reports = f"Digital Understudy {version}", pathlib.Path(sys.argv[2])
target = pathlib.Path(sys.argv[1]) / f"digital-understudy-{version}.zip"
source = zipfile.ZipFile(io.BytesIO(git("archive", "--format=zip", "HEAD")))
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as out:
    out.write(root / "dist/Digital Understudy.html", f"{top}/Digital Understudy.html")
    for name, inside in {"README.md": "README.md", "RESULT.md": "RESULT.md", "LICENSE.txt": "LICENSE", "upgrade-rules.json": "upgrade-rules.json"}.items():
        out.write(root / inside, f"{top}/{name}")
    for folder, files in (("examples", root / "examples"), ("test-report", reports)):
        for f in sorted(files.iterdir()):
            if f.is_file(): out.write(f, f"{top}/{folder}/{f.name}")
    for name in source.namelist():
        if not name.endswith("/") and not name.startswith("examples/"): out.writestr(f"{top}/Source code/{name}", source.read(name))
    out.write(root / "examples/example-person.json", f"{top}/Source code/examples/example-person.json")
print(f"Packed {target.name}, {target.stat().st_size // 1024} KB")
