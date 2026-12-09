"""Konfigurasi global pipeline ML MDL Production Optimizer."""
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
UPLOADS = Path("/mnt/user-data/uploads")
SRC = {
    "production": UPLOADS / "Tabel_Data_Proses_Produksi__6_.xlsx",
    "extruder": UPLOADS / "HISTORY_EXTRUDER_2026.xlsx",
    "tooling": UPLOADS / "Salinan_dari_2__Checklist_Persiapan_Tooling_2026_-_History_PM.csv",
}
OUT_JS = ROOT / "data" / "data3.js"
OUT_JSON = ROOT / "ml" / "results.json"
YEAR_START = "2026-01-01"
DATA_END = "2026-09-30"        # akhir data shift pada Excel produksi
SNAPSHOT = "2026-11-26"         # tanggal update HM extruder
SHIFT_HOURS = 8.0
# Jadwal shift resmi plant Ngoro (diperbarui v4). Shift 3 melewati tengah malam.
SHIFT_SCHEDULE = {1: ("08:00", "16:00"), 2: ("16:00", "24:00"), 3: ("24:00", "08:00")}
SHIFT_START_HOUR = 8            # jam mulai Shift 1; pemotongan data sensor per shift harus memakai ini
OEE_TARGET = 85.0               # target minimal OEE plant (%)
# Syarat bukti pemakaian recipe/line agar boleh jadi rekomendasi utama (pilihan "Standar" di dashboard)
EVIDENCE_MIN_SHIFT = 30
EVIDENCE_MIN_SPAN_DAYS = 21
HOLDOUT_FROM = "2026-08-01"     # uji hold-out Agu-Sep
WALK_FORWARD = ["2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01"]
TARGETS = {"oee": "OEE (%)", "rej_pct": "Reject (%)", "kwh": "Energi (kWh/kg)", "pr": "PR (%)"}
RANGES = {"melt": (100, 300), "load": (20, 110), "dos": (5, 400)}
MIN_OUTPUT_KG = 500
CATEGORICAL = ["line", "product", "dies", "recipe", "silo"]
FEATURE_SETS = {
    "A. Dasar (sensor + produk)": ["melt", "load", "dos_rel", "shift", "roll_oee", "roll_rej"],
    "B. + Kondisi extruder": ["melt", "load", "dos_rel", "shift", "roll_oee", "roll_rej",
                             "screw_age_h", "screw_life_frac", "barrel_life_frac", "gearbox_life_frac", "screw_replaced"],
    "C. + Extruder + tooling dies": ["melt", "load", "dos_rel", "shift", "roll_oee", "roll_rej",
                                   "screw_age_h", "screw_life_frac", "barrel_life_frac", "gearbox_life_frac", "screw_replaced",
                                   "dies_days_since_event", "dies_events_30d", "dies_known"],
}
