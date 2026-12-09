"""Loader tiga sumber data: produksi per shift, history extruder, checklist tooling dies."""
import re, warnings
import numpy as np, pandas as pd, openpyxl
from .config import SRC, RANGES, MIN_OUTPUT_KG
warnings.filterwarnings("ignore")
COLS = ["tgl","shift","line","plan","prod","dies","rec","rec_oee","silo","silo_oee","oee","ar","pr","qr","out","rej","en","melt","load","dos"]

def _norm(s):
    return re.sub(r"\s+", " ", str(s)).strip()

def load_production():
    frames = []
    for l in range(1, 19):
        d = pd.read_excel(SRC["production"], sheet_name=f"Line {l:02d}", header=2)
        d = d.loc[:, [c for c in d.columns if not str(c).startswith("Unnamed")]]
        d.columns = COLS[: len(d.columns)]
        d["line_no"] = l
        frames.append(d)
    D = pd.concat(frames, ignore_index=True)
    D = D[D.tgl.notna()].copy()
    for k in ("oee","ar","pr","qr","out","rej","en","melt","load","dos"):
        D[k] = pd.to_numeric(D[k], errors="coerce")
    D = D.dropna(subset=["oee", "out"])
    D["tgl"] = pd.to_datetime(D.tgl, errors="coerce"); D = D[D.tgl.notna()]
    D["product"] = D["prod"].map(_norm)
    D["recipe"] = D["rec"].map(_norm); D["silo"] = D["silo"].map(_norm); D["dies"] = D["dies"].map(_norm)
    D["day"] = (D.tgl - pd.Timestamp("2026-01-01")).dt.days
    for k in ("oee", "ar", "pr", "qr"):
        D[k] = D[k] * 100
    D["productive"] = (D.oee > 0) & (D.out >= MIN_OUTPUT_KG)
    D["rej_pct"] = np.where(D.out > 0, D.rej / D.out * 100, np.nan)
    D["kwh"] = D.en.where((D.en > .05) & (D.en < 1))
    for k, (lo, hi) in RANGES.items():
        D[k] = D[k].where((D[k] >= lo) & (D[k] <= hi))
    return D

def load_extruder():
    """Parse sheet Summary (komponen per extruder) dan 'HM GB' (hour meter per line)."""
    wb = openpyxl.load_workbook(SRC["extruder"], data_only=True)
    ws = wb["Summary"]; rows = list(ws.iter_rows(values_only=True)); hdr = None
    for i, r in enumerate(rows):
        if r and any(isinstance(v, str) and v.strip().startswith("Part Machine") for v in r): hdr = i; break
    idx = {}
    for j, v in enumerate(rows[hdr]):
        if isinstance(v, str):
            t = v.strip()
            for key, name in (("No. Machine", "mach"), ("Part Machine", "part"), ("Standard Lifetime", "std"), ("Actual Lifetime", "act")):
                if t.startswith(key): idx[name] = j
    parts, cur = [], None
    for r in rows[hdr + 1:]:
        m = r[idx["mach"]] if len(r) > idx["mach"] else None
        if isinstance(m, str) and m.upper().startswith("EXTRUDER"):
            cur = int(re.search(r"EXTRUDER\s*(\d+)", m.upper()).group(1))
        p, s, a = (r[idx[k]] if len(r) > idx[k] else None for k in ("part", "std", "act"))
        if cur and isinstance(p, str) and isinstance(s, (int, float)) and isinstance(a, (int, float)):
            parts.append((cur, _norm(p).lower(), float(s), float(a)))
    P = pd.DataFrame(parts, columns=["line", "part", "std", "act"])
    P["part"] = P.part.map(lambda x: "gearbox" if "gear box" in x else "pressbox" if "press" in x else "barrel" if "barrel" in x else "screw" if "screw" in x else "bearing" if "bearing" in x else "other")
    hm = {}
    for r in wb["HM GB "].iter_rows(values_only=True):
        if r and isinstance(r[0], (int, float)) and isinstance(r[1], (int, float)) and 1 <= r[0] <= 18: hm[int(r[0])] = float(r[1])
    return P[P.part != "other"].drop_duplicates(["line", "part"]), hm

def load_tooling():
    raw = pd.read_csv(SRC["tooling"], header=None, dtype=str, keep_default_na=False)
    ev = raw.iloc[1:, :6].copy(); ev.columns = ["tanggal", "hm", "line", "produk", "status", "ket"]
    ev = ev[ev.line.str.match(r"^L\d+", na=False)]
    ev["tanggal"] = pd.to_datetime(ev.tanggal.str.replace(r"\s+", " ", regex=True).str.strip(), format="%d %b %Y", errors="coerce")
    ev["hm"] = pd.to_numeric(ev.hm, errors="coerce"); ev["line"] = ev.line.str.extract(r"(\d+)").astype(int)
    for c in ("produk", "status", "ket"): ev[c] = ev[c].map(_norm)
    ev = ev.dropna(subset=["tanggal"]).sort_values("tanggal")
    sm = raw.iloc[2:, 8:13].copy(); sm.columns = ["line", "bd", "avg_hm", "std_hm", "dies_std"]; sm["line"] = sm.line.str.strip()
    sm = sm[sm.line.str.match(r"^L\d+$", na=False)]
    for c in ("bd", "avg_hm", "std_hm"): sm[c] = pd.to_numeric(sm[c], errors="coerce")
    sm["line"] = sm.line.str.extract(r"(\d+)").astype(int)
    return ev.reset_index(drop=True), sm.reset_index(drop=True)
