"""Rekayasa fitur: sensor ternormalisasi, rolling KPI, umur komponen extruder, riwayat dies."""
import numpy as np, pandas as pd
from .config import SHIFT_HOURS, DATA_END, SNAPSHOT, CATEGORICAL
TOOLING_START = pd.Timestamp("2026-06-21")

def add_rolling(D, window=10):
    D = D.sort_values(["line_no", "tgl", "shift"]).copy()
    g = D.groupby("line_no")
    D["roll_oee"] = g.oee.transform(lambda s: s.shift(1).rolling(window, min_periods=3).mean())
    D["roll_rej"] = g.rej_pct.transform(lambda s: s.shift(1).rolling(window, min_periods=3).mean())
    D["dos_rel"] = D.dos / g.dos.transform("median")
    return D

def add_extruder(D, parts, hm):
    """Umur screw saat shift t = lifetime aktual sekarang dikurangi jam jalan setelah t.
    Jam jalan setelah akhir data (Okt-Nov) diestimasi dari rata-rata jam jalan/hari Jan-Sep."""
    gap_days = (pd.Timestamp(SNAPSHOT) - pd.Timestamp(DATA_END)).days
    pv = parts.pivot(index="line", columns="part", values=["act", "std"])
    out = []
    for l, g in D.groupby("line_no"):
        g = g.sort_values(["tgl", "shift"]).copy()
        run = np.where(g.oee > 0, SHIFT_HOURS, 0.0)
        rate = run.sum() / max(g.day.nunique(), 1)
        after = run[::-1].cumsum()[::-1] - run + rate * gap_days
        for part in ("screw", "barrel", "gearbox"):
            try: act, std = pv.loc[l, ("act", part)], pv.loc[l, ("std", part)]
            except KeyError: act = std = np.nan
            age = act - after
            g[f"{part}_age_h"] = np.where(age >= 0, age, np.nan)
            g[f"{part}_life_frac"] = np.clip(g[f"{part}_age_h"] / std, 0, 1.6)
        g["screw_replaced"] = (g.screw_age_h.isna()).astype(int)
        g["hm_total"] = hm.get(l, np.nan)
        out.append(g)
    return pd.concat(out)

def add_tooling(D, ev):
    D = D.copy(); D["dies_known"] = (D.tgl >= TOOLING_START).astype(int)
    d_since, n30 = np.full(len(D), np.nan), np.zeros(len(D))
    for l, idx in D.groupby("line_no").indices.items():
        e = ev[ev.line == l].tanggal.values
        t = D.iloc[idx].tgl.values
        for k, ti in zip(idx, t):
            prior = e[e <= ti]
            if prior.size: d_since[k] = (ti - prior.max()) / np.timedelta64(1, "D")
            n30[k] = ((e <= ti) & (e > ti - np.timedelta64(30, "D"))).sum()
    D["dies_days_since_event"] = d_since; D["dies_events_30d"] = n30
    return D

def build_table(D, parts, hm, ev):
    D = add_rolling(D[D.productive].copy())
    D = add_extruder(D, parts, hm); D = add_tooling(D, ev)
    D["line"] = D.line_no.astype(str); D["shift"] = D["shift"].astype(float)
    return D.reset_index(drop=True)
