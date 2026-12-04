"""ساخت APK امضاشده 1.0.2 از خط رسمی Web-to-APK Factory.

فقط در پوشهٔ بستهبندی این محصول: قفل افقی + حالت تمامصفحهٔ غوطهور با حفظ چرخهٔ
عمر Activity. موتور اندروید Factory، کلید امضا و شناسهٔ بسته تغییری نمیکند.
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
IMMERSIVE = """
    private void applyImmersive() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyImmersive();
    }
"""


class PolishedWebApk(WebApkEngine):
    def _prepare(self, wrapper, source, package, label, opts, log):
        rep = super()._prepare(wrapper, source, package, label, opts, log)
        d = paths.project_dir(wrapper)
        mf = d / "AndroidManifest.xml"
        text = mf.read_text(encoding="utf-8")
        if "screenOrientation" not in text:
            text = text.replace('android:exported="true">',
                                'android:exported="true" android:screenOrientation="landscape">')
            mf.write_text(text, encoding="utf-8")
        java = d / "java" / Path(package.replace(".", "/")) / "MainWebActivity.java"
        code = java.read_text(encoding="utf-8")
        if "SYSTEM_UI_FLAG_IMMERSIVE_STICKY" not in code:
            if "import android.view.View;" not in code:
                code = code.replace("import android.widget.LinearLayout;",
                                    "import android.view.View;\nimport android.widget.LinearLayout;")
            code = code.replace("setContentView(root);",
                                "setContentView(root);\n        applyImmersive();")
            code = code.replace("    @Override\n    protected void onPause() {",
                                IMMERSIVE + "\n    @Override\n    protected void onPause() {")
            java.write_text(code, encoding="utf-8")
        rep["immersive"] = "SYSTEM_UI_FLAG_IMMERSIVE_STICKY" in java.read_text(encoding="utf-8")
        return rep


eng = PolishedWebApk()
log = common.RunLog()
opts = {
    "source_project": SOURCE,
    "product_type": "game3d-web",
    "package": "com.aifactory.test.templelight",
    "label": "راز معبد نور",
    "version": "1.0.2",
}
report = {"ok": False, "engine": eng.id, "version": "1.0.2",
          "orientation": "landscape", "immersive": False, "stages": []}
try:
    av = eng.available()
    report["stages"].append({"stage": "environment", "ok": bool(av.get("ok")), "notes": av.get("notes")})
    if not av.get("ok"):
        raise RuntimeError("environment unavailable")
    built = eng.build(WRAPPER, opts, log)
    report["build"] = built
    report["immersive"] = bool((built.get("prepared") or {}).get("immersive"))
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
                  ("ok", "version", "apk", "sha256", "package", "immersive", "error", "runtime")},
                 ensure_ascii=False, indent=2, default=str))
