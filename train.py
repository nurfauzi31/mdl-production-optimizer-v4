"""Training, validasi walk-forward, hold-out Agu-Sep, ablasi fitur, dan permutation importance."""
import json, sys, time
import numpy as np, pandas as pd
from sklearn.inspection import permutation_importance
from sklearn.metrics import mean_absolute_error, r2_score
from .config import *
from .loaders import load_production, load_extruder, load_tooling
from .features import build_table
from .models import make_model, LineProductBaseline

MODELS = ["Ridge", "RandomForest", "GradientBoosting"]

def split(T, cut):
    c = pd.Timestamp(cut); return T[T.tgl < c], T[T.tgl >= c]

def cv_mae(T, target, num):
    """Rata-rata MAE walk-forward: latih sebelum bulan uji, uji bulan berikutnya."""
    res = {m: [] for m in MODELS}
    for cut in WALK_FORWARD:
        tr = T[T.tgl < pd.Timestamp(cut)]; te = T[(T.tgl >= pd.Timestamp(cut)) & (T.tgl < pd.Timestamp(cut) + pd.offsets.MonthBegin(1))]
        tr, te = tr.dropna(subset=[target]), te.dropna(subset=[target])
        if len(tr) < 300 or len(te) < 50: continue
        for m in MODELS:
            res[m].append(mean_absolute_error(te[target], make_model(m, num).fit(tr, tr[target]).predict(te)))
    return {m: float(np.mean(v)) if v else None for m, v in res.items()}

def run(targets=None):
    t0 = time.time(); targets = targets or list(TARGETS); D = load_production(); parts, hm = load_extruder(); ev, sm = load_tooling()
    T = build_table(D, parts, hm, ev); tr0, te0 = split(T, HOLDOUT_FROM)
    out = json.loads(OUT_JSON.read_text()) if OUT_JSON.exists() else {"targets": {}, "importance": []}
    out.update({"rows": int(len(T)), "train": int(len(tr0)), "holdout": int(len(te0))})
    for tg in targets:
        label = TARGETS[tg]
        tr, te = tr0.dropna(subset=[tg]), te0.dropna(subset=[tg])
        base = LineProductBaseline().fit(tr, tr[tg]); b = base.predict(te)
        entry = {"label": label, "baseline": {"mae": float(mean_absolute_error(te[tg], b)), "r2": float(r2_score(te[tg], b))}, "sets": {}}
        for fs, num in FEATURE_SETS.items():
            cv = cv_mae(T, tg, num); rows = []
            for m in MODELS:
                p = make_model(m, num).fit(tr, tr[tg]).predict(te)
                rows.append({"model": m, "mae": float(mean_absolute_error(te[tg], p)), "r2": float(r2_score(te[tg], p)), "cv_mae": cv[m]})
            best = min(rows, key=lambda r: r["cv_mae"] if r["cv_mae"] is not None else 9e9)
            entry["sets"][fs] = {"rows": rows, "best": best["model"]}
            print(f"{tg:8s} {fs:30s} best={best['model']:16s} mae={best['mae']:.4f} r2={best['r2']:.3f} (baseline {entry['baseline']['mae']:.4f})", flush=True)
        out["targets"][tg] = entry
    if "oee" not in targets: OUT_JSON.write_text(json.dumps(out, indent=1)); return out, T, parts, hm, ev, sm
    num = FEATURE_SETS["C. + Extruder + tooling dies"]; tr, te = tr0.dropna(subset=["oee"]), te0.dropna(subset=["oee"])
    mdl = make_model("GradientBoosting", num).fit(tr, tr.oee)
    pi = permutation_importance(mdl, te[num + CATEGORICAL], te.oee, n_repeats=5, random_state=7, scoring="neg_mean_absolute_error")
    names = num + CATEGORICAL
    out["importance"] = sorted([{"feature": n, "drop": float(v)} for n, v in zip(names, pi.importances_mean)], key=lambda r: -r["drop"])
    out["seconds"] = round(time.time() - t0, 1)
    OUT_JSON.write_text(json.dumps(out, indent=1)); print("done", out["seconds"], "s"); return out, T, parts, hm, ev, sm

if __name__ == "__main__":
    run(sys.argv[1:] or None)
