#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -m venv .venv
.venv/bin/pip install --only-binary=:all: opencv-python-headless==5.1.0.95 numpy==2.5.5
cd verification
base=https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models
fetch_model(){
  curl -fsSL --retry 2 "$base/$1" -o "$2.part"
  echo "$3  $2.part" | sha256sum -c -
  mv "$2.part" "$2"
}
fetch_model face_detection_yunet/face_detection_yunet_2023mar.onnx yunet.onnx 8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4
fetch_model face_recognition_sface/face_recognition_sface_2021dec.onnx sface.onnx 0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79
