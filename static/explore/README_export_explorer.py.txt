"""Export the 'Try it yourself' explorer assets for the GRADE project page (illustration only, no claim).

Maps and image scores are those of GRADE (final), recomputed with the thesis recipes:
  development (not MVTec AD 2): grade_zs/v2/rc5_dev.py  (scores(..., rc5=True, rc5/asm/dense), map = rc5/asm/dense)
  MVTec AD 2:                   grade_zs/v2/ad2sg_eval.py (scene-group folds, re-queried verdicts, rc5sg/asm/dense)
  untouched suite:              grade_zs/v2/rc5_eval.py (group-aware folds, rc5g/l448 / denseA+B, two-scale fusion)
Flag = label-free image decision of the final system (two-component GMM posterior > 0.5, rule 'ii_gmm').
Image choice (fixed rule): per category the defective image with the MEDIAN per-image pixel AUROC of the final map
(518-px evaluation geometry), as in the thesis qualitative figure; named exceptions: transistor restricted to the
'misplaced' defect type (logical anomaly), MVTec AD 2 can = tiny GT region (< 0.05 % of the image) with the median score,
normal examples = the normal image with the median score.  Labels/masks only inside guard.stage('eval').
Usage: PYTHONPATH=/mnt/thesis-data/thesis GRADE_ZS_CACHE=/mnt/thesis-data/zs_cache /mnt/thesis-data/envs/zs/bin/python export_explorer.py OUTDIR
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from matplotlib import colormaps
from scipy.ndimage import gaussian_filter, binary_dilation, zoom
from scipy.stats import rankdata
from sklearn.metrics import roc_auc_score
from sklearn.mixture import GaussianMixture
from grade_zs import guard
from grade_zs.evaluate import gt_cache
from grade_zs.manifests import get_manifest, learner_view
import grade_zs.rfdetr_distill.folds as FO

Image.MAX_IMAGE_PIXELS = None
V = Path("/mnt/thesis-data/zs_work/v2")
OUT = Path(sys.argv[1]); (OUT / "x").mkdir(parents=True, exist_ok=True)
CM = colormaps["inferno"]
LONG = 640
DSN = {"mvtec": "MVTec AD", "visa": "VisA", "mpdd": "MPDD", "btad": "BTAD", "mvtec_ad2": "MVTec AD 2",
       "realiad_var20": "Real-IAD Variety", "realiad_varB": "Real-IAD Variety", "ksdd2": "KolektorSDD2",
       "mtd": "Magnetic Tile", "dagm": "DAGM 2007", "eyecandies": "Eyecandies"}
SUITE = {"mvtec": "dev", "visa": "dev", "mpdd": "dev", "btad": "dev", "mvtec_ad2": "dev"}


def topk(M):
    f = M.reshape(len(M), -1); return np.sort(f, 1)[:, -max(1, int(.01 * f.shape[1])):].mean(1)


def gmm_flag(s):
    g = GaussianMixture(2, random_state=0).fit(s[:, None]); hi = int(np.argmax(g.means_[:, 0]))
    return g.predict_proba(s[:, None])[:, hi] > .5


def labelled(ds, c, ids):
    with guard.stage("eval"):
        try:
            ents, G = gt_cache(ds); ok = True
        except Exception:
            ents, G, ok = get_manifest(ds, "test", with_labels=True), None, False
        guard.on_labels(ds, "test")
        idx = [i for i, e in enumerate(ents) if e["cls_name"] == c]
        ce = [ents[i] for i in idx]; assert [e["id"] for e in ce] == list(ids), (ds, c)
        y = np.array([int(e["anomaly"]) for e in ce]); M = np.asarray(G[idx]).astype(bool) if ok else None
    return ce, y, M


def dev_cat(ds, c):
    from grade_zs.v2 import rc5_dev
    ids = [e["id"] for e in rc5_dev.cat_entries(ds, c)]
    S = rc5_dev.scores(ds, c, ids, True, V / "rc5/asm/dense")
    z = np.load(V / "rc5/asm/dense" / f"{ds}_{c}.npz"); assert list(z["ids"]) == ids
    return ids, S, z["map"].astype(np.float32)


def ad2_cat(c):
    DS = "mvtec_ad2"; R = V / "rc5sg"
    FO._GROUPS = json.loads((V / "rc5/groups_dev_ad2scene.json").read_text())["rep"]
    ce = [e for e in learner_view(get_manifest(DS, "test")) if e["cls_name"] == c]; ids = [e["id"] for e in ce]; N = len(ids)
    f = FO.assign_folds(c, ids); FO._GROUPS = None; fo = np.array([f[i] for i in ids])
    ld = lambda p: (lambda J: np.array([J.get(i) if J.get(i) is not None else .5 for i in ids]))(json.load(open(p))["scores"])
    pr = ld(V / f"refgate_vc_sg/{DS}/refgate_{c}.json"); pb = ld(V / f"v3/sonnet/gate/{DS}/vlm_gate_scores_{c}.json")
    nz = lambda d: np.load(R / d / f"{DS}_{c}.npz")
    rh, ph, dz = nz("head"), nz("patch"), nz("asm/dense"); assert list(dz["ids"]) == ids
    zt = lambda s, t: sum(np.where(fo == k, (s - t[fo != k].mean()) / (t[fo != k].std() + 1e-9), 0) for k in range(5))
    D = dz["map"].astype(np.float32)
    S = zt(rh["head_vlm"], pr) + zt(rh["head_teach"], rankdata(pr) / N + rankdata(pb) / N) + ph["img_ref"] + ph["img_refaux"] + zt(topk(D), topk(D))
    return ids, S, D


def gen_cat(ds, c):
    from grade_zs.v2 import rc5, rc5_eval
    from grade_zs.v2.tiled_teacher import geometry
    G = V / "rc5g"; B = str(V / ("var" if ds == "realiad_var20" else "gen"))
    streams = json.loads((G / "groups_all.json").read_text())["streams"]
    ce = [e for e in learner_view(get_manifest(ds, "test")) if e["cls_name"] == c]; ids = [e["id"] for e in ce]
    st = streams.get(f"{ds}/{c}", {}); ch = bool(st.get("grouped_members", 0) > 0 and not st.get("homogeneous", True))
    ld = lambda f: (lambda d: np.array([d.get(i) if d.get(i) is not None else .5 for i in ids]))(json.load(open(f))["scores"])
    pb = ld(V / f"{ds}/gate/vlm_gate_scores_{c}.json"); pr = ld(V / f"refgate_vc/{ds}/refgate_{c}.json")
    nz = lambda d: (lambda z: (z, list(z["ids"]) == ids))(np.load(Path(d) / f"{ds}_{c}.npz"))
    if ch:
        rh, _ = nz(G / "head"); ph, _ = nz(G / "patch"); a, oka = nz(G / "denseA"); b, okb = nz(G / "denseB")
    else:
        rh, _ = nz(B + "_head"); ph, _ = nz(B + "_patch"); a, oka = nz(B + "_denseA"); b, okb = nz(B + "_denseB")
    assert oka and okb
    d5 = (a["map"].astype(np.float32) + b["map"].astype(np.float32)) / 2
    fo5 = rc5_eval.folds(c, ids, True)
    W0, H0 = Image.open(ce[0]["img_path"]).size
    if rc5.needs_tiles(W0, H0):
        zt_, okT = nz(G / "tile4"); assert okT
        d5 = rc5.fuse4(d5, zt_["tiles"].astype(np.float32), zt_["map"].astype(np.float32), geometry(W0, H0, 2), fo5)
    S = rc5_eval.score(ids, pr, pb, rh, ph, topk(d5), fo5)
    return ids, S, d5


def smooth_up(A, H, W):
    a = zoom(A.astype(np.float32), (H / A.shape[0], W / A.shape[1]), order=1)
    return gaussian_filter(a, 4 * min(H, W) / 518)


GENERIC = {"anomaly", "bad", "defect", "anomalous", "ko", "test"}


def dname(e):
    n = str(e.get("specie_name", "")); n = re.sub(r"^MT_", "", n)
    n = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", n).replace("_", " ").strip().lower()
    return "defect" if n in GENERIC or not n else n


def pick(y, S, M518, ce, rule):
    """Fixed rule: the defective image with the median score of its category (detection-representative)."""
    defe = np.flatnonzero(y == 1)
    if rule == "normal":
        n = np.flatnonzero(y == 0); return n[np.argsort(S[n])[len(n) // 2]]
    if rule.startswith("type:"):
        defe = np.array([i for i in defe if rule[5:] in str(ce[i].get("specie_name", ""))])
    if rule == "tiny" and M518 is not None:
        area = M518.reshape(len(M518), -1).mean(1); defe = defe[(area[defe] > 0) & (area[defe] < 5e-4)]
    return defe[np.argsort(S[defe])[len(defe) // 2]]


def export(key, ds, c, rule, note=""):
    global PATHS
    fn = ad2_cat if ds == "mvtec_ad2" else (dev_cat if ds in SUITE else gen_cat)
    ids, S, D = fn(c) if ds == "mvtec_ad2" else fn(ds, c)
    ce, y, M = labelled(ds, c, ids)
    PATHS = [e["img_path"] for e in ce]
    i = pick(y, S, M, ce, rule)
    flag = gmm_flag(S)
    lo, hi = np.percentile(D, 80), np.percentile(D, 99.9)
    im = Image.open(ce[i]["img_path"]).convert("RGB"); W, H = im.size; s = LONG / max(W, H)
    w, h = int(round(W * s)), int(round(H * s)); im = im.resize((w, h), Image.LANCZOS)
    a = np.clip((smooth_up(D[i], h, w) - lo) / (hi - lo + 1e-9), 0, 1)
    rgba = (CM(a) * 255).astype(np.uint8); rgba[..., 3] = (np.clip(a, 0, 1) ** 0.9 * 235).astype(np.uint8)
    im.save(OUT / "x" / f"{key}.webp", quality=82, method=6)
    Image.fromarray(rgba, "RGBA").save(OUT / "x" / f"{key}_map.webp", quality=80, method=6, lossless=False)
    has_gt = bool(M is not None and M[i].any())
    if has_gt:
        g = np.asarray(Image.fromarray(M[i].astype(np.uint8) * 255).resize((w, h), Image.NEAREST)) > 0
        edge = binary_dilation(g, iterations=2) & ~g
        ring = np.zeros((h, w, 4), np.uint8); ring[edge] = (64, 242, 255, 255)
        from skimage import measure as _ms
        from skimage.draw import circle_perimeter
        for rp in _ms.regionprops(_ms.label(g)):
            if rp.area < 0.002 * g.size:                       # tiny region: add a ring so it can be seen
                cy, cx = map(int, rp.centroid)
                for rr in (22, 23):
                    yy, xx = circle_perimeter(cy, cx, rr, shape=g.shape); ring[yy, xx] = (64, 242, 255, 255)
        Image.fromarray(ring, "RGBA").save(OUT / "x" / f"{key}_gt.webp", lossless=True, method=6)
    thr = float(S[flag].min()) if flag.any() else None
    hist, edges = np.histogram(S, bins=24)
    area = float(100 * M[i].mean()) if has_gt else None
    rec = dict(key=key, dataset=DSN[ds], ds=ds, category=c.replace("_", " "), suite="development" if ds in SUITE else "untouched",
               label=int(y[i]), defect=dname(ce[i]) if y[i] else "good",
               score=float(S[i]), percentile=float(100 * (rankdata(S)[i] - 1) / (len(S) - 1)), flagged=bool(flag[i]),
               threshold=thr, smin=float(S.min()), smax=float(S.max()), hist=hist.tolist(), n=len(S), gt=has_gt,
               area_pct=area, w=w, h=h, note=note, rule=rule)
    print(key, ds, c, rec["defect"], "score %.2f pct %.0f flag %s area %s" % (rec["score"], rec["percentile"], rec["flagged"], area), flush=True)
    return rec, (ce, y, S, i, D, lo, hi)


PICKS = [  # key, ds, category, rule, note
    ("bottle", "mvtec", "bottle", "median", ""),
    ("hazelnut", "mvtec", "hazelnut", "median", ""),
    ("transistor", "mvtec", "transistor", "type:misplaced", "Logical anomaly: the transistor is missing or misplaced."),
    ("screw", "mvtec", "screw", "median", ""),
    ("capsule_ok", "mvtec", "capsule", "normal", "A normal part."),
    ("pcb4", "visa", "pcb4", "median", ""),
    ("candle", "visa", "candle", "median", ""),
    ("tubes", "mpdd", "tubes", "median", ""),
    ("btad01", "btad", "01", "median", ""),
    ("fabric", "mvtec_ad2", "fabric", "median", ""),
    ("can_tiny", "mvtec_ad2", "can", "tiny", "Failure mode: a defect far below the resolution of one feature token."),
    ("var20", "realiad_var20", "pitch_connector", "median", ""),
    ("varB", "realiad_varB", "pot_core", "median", ""),
    ("ksdd2", "ksdd2", "ksdd2", "median", ""),
    ("mtd", "mtd", "mtd", "median", ""),
    ("dagm", "dagm", "Class9", "median", ""),
    ("eyecandies", "eyecandies", "Marshmallow", "median", "Hard case: the VLM is weakest on this set (blind 69.8)."),
    ("cashew_ok", "visa", "cashew", "normal", "A normal part."),
]

if __name__ == "__main__":
    only = set(sys.argv[2:])
    recs = []
    keep = {}
    for p in PICKS:
        if only and p[0] not in only: continue
        try:
            r, ctx = export(*p); recs.append(r); keep[p[0]] = ctx
        except Exception as e:
            print("FAIL", p, repr(e)[:300], flush=True)
    # teaser thumbnails: hazelnut stream (illustration)
    if "hazelnut" in keep:
        ce, y, S, qi, D, lo, hi = keep["hazelnut"]
        norm = np.flatnonzero(y == 0); bad = np.flatnonzero((y == 1) & (np.arange(len(y)) != qi))
        refs = norm[np.argsort(S[norm])[:2]]
        rng = np.random.default_rng(3)
        stream = list(rng.choice(norm[np.argsort(S[norm])[2:]], 5, replace=False)) + list(rng.choice(bad, 3, replace=False))
        rng.shuffle(stream)
        for j, i in enumerate(stream):
            Image.open(ce[i]["img_path"]).convert("RGB").resize((320, 320), Image.LANCZOS).save(OUT / "x" / f"t_s{j}.webp", quality=80)
        for j, i in enumerate(refs):
            Image.open(ce[i]["img_path"]).convert("RGB").resize((400, 400), Image.LANCZOS).save(OUT / "x" / f"t_r{j}.webp", quality=82)
        Image.open(ce[qi]["img_path"]).convert("RGB").resize((400, 400), Image.LANCZOS).save(OUT / "x" / "t_q.webp", quality=82)
        rest = [i for i in bad if i not in stream]
        di = rest[np.argsort(-S[rest])[len(rest) // 3]]           # a new defective image for the deployment step
        for nm, i in (("t_d", di),):
            im = Image.open(ce[i]["img_path"]).convert("RGB").resize((400, 400), Image.LANCZOS); im.save(OUT / "x" / f"{nm}.webp", quality=82)
            a = np.clip((smooth_up(D[i], 400, 400) - lo) / (hi - lo + 1e-9), 0, 1)
            rgba = (CM(a) * 255).astype(np.uint8); rgba[..., 3] = (a ** 0.9 * 215).astype(np.uint8)
            base = im.convert("RGBA"); base.alpha_composite(Image.fromarray(rgba, "RGBA")); base.convert("RGB").save(OUT / "x" / f"{nm}map.webp", quality=82)
        json.dump({"stream_defect": [int(y[i]) for i in stream]}, open(OUT / "teaser.json", "w"))
    if not only:
        json.dump(recs, open(OUT / "explore.json", "w"), indent=0)
