# HastaVani Optional ISL Sequence Training & ONNX Export Pipeline

HastaVani runs **out of the box** in any browser with **no external model downloads or API keys required**, using its local multi-landmark + temporal engine (`src/utils/islFeatureExtractor.ts`) covering **30 validated everyday signs** (single-hand, two-hand, orientation, body-relative pose, and dynamic motion).

To expand camera recognition to custom or full **AI4Bharat INCLUDE-50** datasets without changing frontend code, run this reproducible offline training pipeline and place the exported ONNX artifacts into `public/models/`.

## Verified Authentic ISL Sources & Licensing
- **AI4Bharat INCLUDE / INCLUDE-50**: https://huggingface.co/datasets/ai4bharat/INCLUDE (CC-BY-4.0)
- **ISLRTC Official ISL Dictionary**: https://divyangjan.depwd.gov.in/islrtc/ (Government of India reference resource)
- **FDMSE-ISL Dataset**: https://cs.rkmvu.ac.in/~isl/dataset.html (Research / educational portal; check dataset terms)

## Usage

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r training/requirements.txt

# 1. Extract 132-float holistic sequences (2 hands * 21 * 3 + 3 pose pts * 2)
python training/extract_holistic_landmarks.py \
  --dataset-dir path/to/INCLUDE_videos \
  --out-dir training/processed

# 2. Train BiGRU sequence classifier and export ONNX directly into public/models/
python training/train_isl_classifier.py \
  --data-dir training/processed \
  --out-dir public/models \
  --epochs 40
```

When `public/models/isl_sequence_classifier.onnx` and `public/models/labels.json` exist, `src/utils/islOnnxModel.ts` automatically loads them via `onnxruntime-web` in the browser. When absent, HastaVani safely uses the deterministic 30-sign multi-landmark and temporal engine.
