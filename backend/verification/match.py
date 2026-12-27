"""One request per process. No photos or embeddings are written to disk."""
import os
os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "1048576"

import base64
import json
from pathlib import Path
import sys
import cv2 as cv
import numpy as np

cv.setNumThreads(2)
root = Path(__file__).parent
detector = cv.FaceDetectorYN.create(str(root / "yunet.onnx"), "", (512, 512), 0.85)
recognizer = cv.FaceRecognizerSF.create(str(root / "sface.onnx"), "")


def embedding(data):
    raw = base64.b64decode(data.split(",", 1)[1], validate=True)
    if not raw.startswith(b"\xff\xd8"):
        raise ValueError()
    frame = cv.imdecode(np.frombuffer(raw, np.uint8), cv.IMREAD_COLOR)
    if frame is None or frame.shape[:2] != (512, 512):
        raise ValueError()
    _, faces = detector.detect(frame)
    if faces is None or len(faces) != 1 or min(faces[0][2:4]) < 75:
        raise ValueError()
    return recognizer.feature(recognizer.alignCrop(frame, faces[0])).copy()


def compare(images):
    for index, data in enumerate(images):
        try:
            features = embedding(data)
        except (ValueError, cv.error):
            return {"issue": "face", "index": index}
        if index == 0:
            reference = features
        elif data == images[0] or recognizer.match(
            reference, features, cv.FaceRecognizerSF_FR_COSINE
        ) < 0.75:
            return {"issue": "mismatch", "index": index}
    return {"matched": len(images) > 1}


if __name__ == "__main__":
    print(json.dumps(compare(json.load(sys.stdin))))
