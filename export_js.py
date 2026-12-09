"""Ekspor data extruder, tooling dies, dan hasil ML ke data/data3.js untuk dashboard."""
import json
from .config import OUT_JS, OUT_JSON
from .loaders import load_extruder, load_tooling

def main():
    parts, hm = load_extruder(); ev, sm = load_tooling()
    ext = {"hm": hm, "parts": {int(l): {r.part: {"std": r.std, "act": r.act} for r in g.itertuples()} for l, g in parts.groupby("line")}}
    tool = {"events": [[r.tanggal.strftime("%Y-%m-%d"), None if r.hm != r.hm else int(r.hm), int(r.line), r.produk, r.status or "-", r.ket] for r in ev.itertuples()],
            "summary": [[int(r.line), int(r.bd), None if r.avg_hm != r.avg_hm else float(r.avg_hm), int(r.std_hm), r.dies_std.strip()] for r in sm.itertuples()]}
    mlx = json.loads(OUT_JSON.read_text())
    OUT_JS.write_text("const EXT=%s;\nconst TOOL=%s;\nconst MLX=%s;\n" % tuple(json.dumps(x, separators=(",", ":"), ensure_ascii=False) for x in (ext, tool, mlx)))
    print("data3.js", OUT_JS.stat().st_size // 1024, "KB")

if __name__ == "__main__":
    main()
