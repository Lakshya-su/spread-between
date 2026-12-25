"""Reproduce the fixed MLP in the website from the bundled UKHSA snapshot."""

import copy
import json
import random
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import torch
from torch import nn

from export_model import export_and_check

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SEED = 42
HISTORY, HORIZON = 21, 7


def load_cases():
    raw = json.loads((ROOT / "data/ukhsa-source.json").read_text(encoding="utf-8"))
    rows = sorted(raw["results"], key=lambda row: row["date"])
    dates = [date.fromisoformat(row["date"]) for row in rows]
    cases = np.array([row["metric_value"] for row in rows], dtype=float)
    if not np.isfinite(cases).all() or (cases < 0).any():
        raise ValueError("Expected finite, nonnegative daily counts")
    if any(b - a != timedelta(days=1) for a, b in zip(dates, dates[1:])):
        raise ValueError("Missing or duplicate specimen dates")
    return dates, cases


def windows(dates, cases, start, count, stride):
    first = dates.index(date.fromisoformat(start))
    indices = range(first, first + count * stride, stride)
    if first < HISTORY or indices[-1] + HORIZON > len(cases):
        raise ValueError("Incomplete history or target week")
    x = np.stack([cases[i - HISTORY:i] for i in indices])
    y = np.array([cases[i:i + HORIZON].mean() for i in indices])
    return x, y


def fit(train, validation):
    random.seed(SEED)
    np.random.seed(SEED)
    torch.manual_seed(SEED)
    torch.set_num_threads(1)

    # One pair of scalars per variable, computed over training windows only.
    log_x, log_y = map(np.log1p, train)
    xm, xs = log_x.mean(), log_x.std()
    ym, ys = log_y.mean(), log_y.std()

    def inputs(x):
        return torch.tensor((np.log1p(x) - xm) / xs, dtype=torch.float32)

    def targets(y):
        return torch.tensor((np.log1p(y) - ym) / ys, dtype=torch.float32).reshape(-1, 1)

    x, y = inputs(train[0]), targets(train[1])
    vx, vy = inputs(validation[0]), targets(validation[1])
    net = nn.Sequential(
        nn.Linear(HISTORY, 16), nn.ReLU(),
        nn.Linear(16, 8), nn.ReLU(), nn.Linear(8, 1),
    )
    optimizer = torch.optim.Adam(net.parameters(), lr=0.003, weight_decay=0.001)
    best, best_epoch, state = float("inf"), 0, None
    for epoch in range(1, 501):
        net.train()
        optimizer.zero_grad()
        loss = nn.functional.mse_loss(net(x), y)
        loss.backward()
        optimizer.step()
        net.eval()
        with torch.no_grad():
            error = nn.functional.mse_loss(net(vx), vy).item()
        if error < best - 1e-5:
            best, best_epoch = error, epoch
            state = copy.deepcopy(net.state_dict())
        if epoch - best_epoch >= 50:
            break
    if state is None:
        raise RuntimeError("No valid checkpoint")
    net.load_state_dict(state)
    net.eval()

    @torch.no_grad()
    def predict(values):
        z = net(inputs(values)).numpy().ravel() * ys + ym
        return np.maximum(0, np.expm1(z))

    model = {
        "schema": 1, "architecture": [HISTORY, 16, 8, 1],
        "x_mean": float(xm), "x_std": float(xs),
        "y_mean": float(ym), "y_std": float(ys),
        "layers": [
            {"weights": layer.weight.detach().tolist(), "bias": layer.bias.detach().tolist()}
            for layer in net if isinstance(layer, nn.Linear)
        ],
        "training": {
            "seed": SEED, "best_epoch": best_epoch, "training_end": "2020-10-31",
            "validation_end": "2020-11-28",
            "source": "UKHSA England cases by specimen date, historical snapshot 2026-11-02",
        },
    }
    return model, predict


def scores(sample, predict):
    x, y = sample

    def errors(pred):
        delta = y - pred
        return {"MAE": float(np.abs(delta).mean()), "RMSE": float(np.sqrt((delta**2).mean()))}

    return {"naive_last7": errors(x[:, -7:].mean(axis=1)), "mlp": errors(predict(x))}


def main():
    dates, cases = load_cases()
    # First history starts April 1. Last training target ends October 31.
    train = windows(dates, cases, "2020-04-22", 187, 1)
    validation = windows(dates, cases, "2020-11-01", 4, 7)
    model, predict = fit(train, validation)
    # These eight original evaluation weeks are distinct from the 28 website weeks.
    evaluation = windows(dates, cases, "2020-12-01", 8, 7)
    report = {
        "numpy": np.__version__, "torch": torch.__version__,
        "best_epoch": model["training"]["best_epoch"],
        "validation": scores(validation, predict),
        "evaluation": scores(evaluation, predict),
    }
    export_and_check(ROOT, model, predict, report)


if __name__ == "__main__":
    main()
