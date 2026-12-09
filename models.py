"""Definisi model, preprocessing, dan baseline."""
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from .config import CATEGORICAL

def preprocessor(num, scale):
    n = [SimpleImputer(strategy="median")] + ([StandardScaler()] if scale else [])
    return ColumnTransformer([("num", make_pipeline(*n), num),
                              ("cat", OneHotEncoder(handle_unknown="ignore", min_frequency=5), CATEGORICAL)])

def make_model(name, num):
    est = {"Ridge": Ridge(alpha=3.0),
           "RandomForest": RandomForestRegressor(n_estimators=90, min_samples_leaf=5, n_jobs=-1, random_state=7),
           "GradientBoosting": GradientBoostingRegressor(n_estimators=120, max_depth=3, learning_rate=.06, subsample=.8, random_state=7)}[name]
    return Pipeline([("prep", preprocessor(num, name == "Ridge")), ("est", est)])

class LineProductBaseline:
    """Median historis per line+produk, fallback ke median line lalu median global."""
    def fit(self, X, y):
        d = X[["line", "product"]].copy(); d["y"] = np.asarray(y)
        self.lp = d.groupby(["line", "product"]).y.median().to_dict(); self.l = d.groupby("line").y.median().to_dict(); self.g = d.y.median(); return self
    def predict(self, X):
        return np.array([self.lp.get((a, b), self.l.get(a, self.g)) for a, b in zip(X.line, X["product"])])
