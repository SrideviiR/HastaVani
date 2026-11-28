"""
Extract 132-dimensional holistic landmark sequences per video frame
matching src/utils/islFeatureExtractor.ts (`extractHolisticFeatureVector`):
  - Hand 0: 21 landmarks * (x, y, z) wrist-centered & palm-normalized = 63 floats
  - Hand 1: 21 landmarks * (x, y, z) wrist-centered & palm-normalized = 63 floats
  - Pose upper-body summary: nose (x,y), left_shoulder (x,y), right_shoulder (x,y) = 6 floats
Total feature dimension = 132.

Dataset source: AI4Bharat INCLUDE / INCLUDE-50 (CC-BY-4.0)
https://huggingface.co/datasets/ai4bharat/INCLUDE
"""

import argparse
import json
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np

FEATURE_DIM = 132
SEQUENCE_LENGTH = 24


def normalize_hand(landmarks) -> np.ndarray:
    arr = np.zeros(63, dtype=np.float32)
    if not landmarks or len(landmarks) < 21:
        return arr
    wrist = landmarks[0]
    mid_mcp = landmarks[9]
    scale = max(0.05, float(np.hypot(wrist.x - mid_mcp.x, wrist.y - mid_mcp.y)))
    for i in range(21):
        arr[i * 3] = (landmarks[i].x - wrist.x) / scale
        arr[i * 3 + 1] = (landmarks[i].y - wrist.y) / scale
        arr[i * 3 + 2] = (landmarks[i].z - wrist.z) / scale
    return arr


def extract_video_sequence(video_path: Path, hands_detector, pose_detector) -> np.ndarray:
    cap = cv2.VideoCapture(str(video_path))
    frames_features = []
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        hand_res = hands_detector.process(rgb)
        pose_res = pose_detector.process(rgb)

        vec = np.zeros(FEATURE_DIM, dtype=np.float32)
        if hand_res.multi_hand_landmarks:
            for idx, hand_lms in enumerate(hand_res.multi_hand_landmarks[:2]):
                vec[idx * 63 : (idx + 1) * 63] = normalize_hand(hand_lms.landmark)

        if pose_res.pose_landmarks and len(pose_res.pose_landmarks.landmark) >= 13:
            pl = pose_res.pose_landmarks.landmark
            vec[126:132] = np.array(
                [pl[0].x, pl[0].y, pl[11].x, pl[11].y, pl[12].x, pl[12].y],
                dtype=np.float32,
            )
        frames_features.append(vec)
    cap.release()

    if not frames_features:
        return np.zeros((SEQUENCE_LENGTH, FEATURE_DIM), dtype=np.float32)

    # Uniformly resample to SEQUENCE_LENGTH frames
    indices = np.linspace(0, len(frames_features) - 1, SEQUENCE_LENGTH).astype(int)
    return np.stack([frames_features[i] for i in indices], axis=0)


def main():
    parser = argparse.ArgumentParser(description="Extract 132-dim holistic landmarks from ISL video folders.")
    parser.add_argument("--dataset-dir", type=Path, required=True, help="Root folder containing <label>/*.mp4 videos")
    parser.add_argument("--out-dir", type=Path, default=Path("training/processed"), help="Output directory for .npy files")
    args = parser.parse_args()

    args.out_dir.mkdir(parents=True, exist_ok=True)
    mp_hands = mp.solutions.hands
    mp_pose = mp.solutions.pose

    labels = sorted([p.name for p in args.dataset_dir.iterdir() if p.is_dir()])
    X_list, y_list = [], []

    with (
        mp_hands.Hands(static_image_mode=False, max_num_hands=2, min_detection_confidence=0.5) as hands,
        mp_pose.Pose(static_image_mode=False, model_complexity=1, min_detection_confidence=0.5) as pose,
    ):
        for class_idx, label in enumerate(labels):
            class_dir = args.dataset_dir / label
            videos = [p for p in class_dir.iterdir() if p.suffix.lower() in {".mp4", ".mov", ".avi", ".mkv"}]
            print(f"[{class_idx + 1}/{len(labels)}] Extracting {label}: {len(videos)} videos")
            for vid in videos:
                seq = extract_video_sequence(vid, hands, pose)
                X_list.append(seq)
                y_list.append(class_idx)

    if not X_list:
        raise RuntimeError(f"No video files found under {args.dataset_dir}")

    np.save(args.out_dir / "X.npy", np.stack(X_list, axis=0))
    np.save(args.out_dir / "y.npy", np.array(y_list, dtype=np.int64))
    with open(args.out_dir / "labels.json", "w", encoding="utf-8") as f:
        json.dump(labels, f, indent=2)
    print(f"Saved {len(X_list)} sequences across {len(labels)} classes to {args.out_dir}")


if __name__ == "__main__":
    main()
