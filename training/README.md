# 复现神经网络训练

这里提供「模型对照」中全连接神经网络的训练、权重导出和逐周核验代码。训练只读取仓库内的 [UKHSA 英格兰每日病例快照](../data/ukhsa-source.json)，无需重新下载病例或安装显卡驱动。浏览器使用已导出的权重，打开网站时不会执行训练。

## 快速复现

在仓库根目录运行以下命令。示例使用 Windows PowerShell、Python 3.12 和 CPU 版 PyTorch。首次安装依赖需要联网。

```powershell
py -3.12 -m venv training/.venv
training/.venv/Scripts/python.exe -m pip install torch==2.11.0 --index-url https://download.pytorch.org/whl/cpu
training/.venv/Scripts/python.exe -m pip install -r training/requirements.txt
training/.venv/Scripts/python.exe training/train.py
```

在 Linux 上可用 `python3.12` 创建虚拟环境，并将后续命令中的解释器路径换成 `training/.venv/bin/python`。

[train.py](train.py) 训练模型并恢复验证误差最低的检查点，随后调用 [export_model.py](export_model.py)。生成的文件仅写入 `training/output/`，不会覆盖网站数据。

- `neural-model.js` 与网页使用的模型格式相同，包含网络权重、偏置、标准化参数和训练信息。
- `report.json` 记录依赖版本、最佳轮次、评估指标和逐周差异。重复运行会更新这两个文件。

## 训练和评估怎样分开

每个样本使用目标周之前连续 21 天的报告病例数，估计接下来 7 天的日均报告病例数。日期按采样日统计。下表的日期均指目标周覆盖范围。

| 用途 | 日期 | 样本数 | 取样方式 |
| --- | --- | ---: | --- |
| 训练 | 2020-04-22 至 2020-10-31 | 187 | 逐日滑动，首个输入从 4 月 1 日开始 |
| 验证与早停 | 2020-11-01 至 2020-11-28 | 4 | 每 7 天取一个目标周 |
| 原实验评估 | 2020-12-01 至 2021-01-25 | 8 | 固定权重，逐周评估 |
| 网页结果核验 | 2021 年 2–4 月、7–8 月、10–11 月 | 28 | 读取网页保存的 21 天输入，逐周复算 |

输入和目标分别做 `log1p` 变换，均值与标准差只用训练样本计算。全连接网络的层宽为 21 → 16 → 8 → 1，两个隐藏层使用 ReLU。训练使用 CPU 单线程、随机种子 42、全批量 Adam、学习率 0.003、权重衰减 0.001，损失为标准化目标的均方误差。最多训练 500 轮，验证损失连续 50 轮未比最优值降低超过 0.00001 时停止。输出经反标准化和 `expm1` 还原，负值截为零。

## 如何看核验结果

原实验选中第 49 轮。8 个评估周中，神经网络的平均绝对误差为 7,830.6 例/日，最近 7 天均值为 9,029.8 例/日。网页另选了 28 个历史目标周，合并后最近 7 天均值误差最低。两组结果覆盖的日期不同，均为历史回顾，不能据此推断哪种方法在未来一定更准。

脚本在训练结束后才读取以下参照文件。

- `model_exact_match` 比较导出模型与 [网页模型](../data/neural-model.js) 的全部参数和元数据。
- `max_reference_error` 和 `max_website_error` 分别是重训模型与 [PyTorch 参考输出](../tests/neural-cases.json)、[网页对照表](../data/model-comparison.js) 的最大绝对差，单位为例/日。它们衡量复现差异，与模型相对于实际病例的误差不同。

模型完全匹配、28 个目标周及其输入一致、两项最大差异均小于 0.1 例/日时显示 `PASS`。不同平台的浮点运算可能导致参数略有差异。若检查失败，请先核对运行环境和报告，保留原始参照文件。

安装了 Node.js 的用户还可在仓库根目录运行 `node --test tests/neural-inference.test.cjs`，独立验证浏览器推理代码与 PyTorch 参考输出的一致性。
