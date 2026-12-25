"""Export locally and compare with the published model and weekly examples."""

import json

import numpy as np


def read_js(path, name):
    text = path.read_text(encoding="utf-8").strip()
    prefix = f"window.{name}="
    if not text.startswith(prefix):
        raise ValueError(f"Unexpected data file: {path.name}")
    return json.loads(text[len(prefix):].removesuffix(";"))


def export_and_check(root, model, predict, report):
    data = root / "data"
    reference = read_js(data / "neural-model.js", "NEURAL_MODEL")
    inputs = read_js(data / "neural-inputs.js", "NEURAL_INPUTS")
    groups = read_js(data / "model-comparison.js", "MODEL_COMPARISON")
    rows = [row for group in groups for row in group["rows"]]
    fixtures = json.loads((root / "tests/neural-cases.json").read_text(encoding="utf-8"))
    expected = {row["start"]: row for row in fixtures}
    if not (len(fixtures) == len(inputs) == len(rows) == 28
            and set(expected) == set(inputs) == {row["start"] for row in rows}):
        raise ValueError("Expected 28 matching target weeks")

    weekly = []
    for row in rows:
        week = row["start"]
        if inputs[week] != expected[week]["input"]:
            raise ValueError(f"Different input for {week}")
        # Match the original one-window-at-a-time PyTorch export.
        value = float(predict(np.array([inputs[week]], dtype=float))[0])
        weekly.append({
            "start": week, "prediction": value,
            "reference_error": abs(value - expected[week]["pytorch"]),
            "website_error": abs(value - row["mlp"]),
        })

    report.update({
        "model_exact_match": model == reference,
        "max_reference_error": max(r["reference_error"] for r in weekly),
        "max_website_error": max(r["website_error"] for r in weekly),
    })
    output = root / "training" / "output"
    output.mkdir(exist_ok=True)
    js = "window.NEURAL_MODEL=" + json.dumps(model, separators=(",", ":"), allow_nan=False) + ";"
    (output / "neural-model.js").write_text(js, encoding="utf-8")
    (output / "report.json").write_text(
        json.dumps({**report, "weeks": weekly}, indent=2, allow_nan=False), encoding="utf-8"
    )
    print(json.dumps(report, indent=2))
    if max(report["max_reference_error"], report["max_website_error"]) >= 0.1:
        raise SystemExit("Prediction difference reached 0.1 cases/day. Check report.json.")
    if not report["model_exact_match"]:
        raise SystemExit("Weekly outputs agree within tolerance, but model parameters differ.")
    print("PASS: exact model match and 28 weekly checks")
