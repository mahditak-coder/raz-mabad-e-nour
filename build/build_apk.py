"""ساخت APK امضاشده از خط رسمی Web-to-APK Factory.

فقط جهت صفحه در manifest پوشهٔ بستهبندی قفل میشود؛ موتور اندروید و زنجیرهٔ
امضا/اعتبارسنجی Factory دستکاری نمیشود و هیچ کلیدی ساخته نمیشود.
"""
import json
import sys
from pathlib import Path

ROOT = "/data/data/com.termux/files/home/AI-Factory"
sys.path.insert(0, ROOT)
from core import paths  # noqa: E402
from core.engines import common  # noqa: E402
from core.engines.webapk import WebApkEngine  # noqa: E402

SOURCE = "راز معبد نور"
WRAPPER = "راز معبد نور APK"


class LandscapeWebApk(WebApkEngine):
    def _prepare(self, wrapper, source, package, label, opts, log):
        rep = super()._prepare(wrapper, source, package, label, opts, log)
        mf = paths.project_dir(wrapper) / "AndroidManifest.xml"
        text = mf.read_text(encoding="utf-8")
        if "screenOrientation" not in text:
            text = text.replace('android:exported="true">',
                                'android:exported="true" android:screenOrientation="landscape">')
            mf.write_text(text, encoding="utf-8")
        return rep


eng = LandscapeWebApk()
log = common.RunLog()
opts = {
    "source_project": SOURCE,
    "product_type": "game3d-web",
    "package": "com.aifactory.test.templelight",
    "label": "راز معبد نور",
    "version": "1.0.0",
}
report = {"ok": False, "engine": eng.id, "orientation": "landscape", "stages": []}
try:
    av = eng.available()
    report["stages"].append({"stage": "environment", "ok": bool(av.get("ok")), "notes": av.get("notes")})
    if not av.get("ok"):
        raise RuntimeError("environment unavailable")
    built = eng.build(WRAPPER, opts, log)
    report["build"] = built
    out = Path(built["output_dir"])
    if not out.is_absolute():
        out = common.config.PROJECTS_DIR / out
    verified = eng.verify_artifacts(out, log, built)
    report["verification"] = verified
    runtime = eng.run(WRAPPER, {"report": built}, log)
    report["runtime"] = runtime
    report.update({"ok": bool(built.get("ok") and verified.get("ok")),
                   "apk": built.get("apk"), "sha256": built.get("sha256"),
                   "package": built.get("package"), "badging": built.get("badging")})
except Exception as exc:  # صادقانه
    report["error"] = type(exc).__name__ + ": " + str(exc)[:400]
report["steps"] = log.steps
out_file = Path(__file__).parent / "apk-report.json"
out_file.write_text(json.dumps(report, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
print(json.dumps({k: report.get(k) for k in
                  ("ok", "apk", "sha256", "package", "error", "runtime")},
                 ensure_ascii=False, indent=2, default=str))
