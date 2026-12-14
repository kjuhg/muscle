# 머슬

개인 운동 기록 앱. 운동을 기록하면 쓴 근육을 몸 그림에 칠해 보여줘요.

- 앱: https://kjuhg.github.io/muscle/
- 운동 기록은 이 저장소에 없어요 (비공개 저장소에 따로 저장).
- 3D 뼈 모형 (`models/skeleton.glb`): BodyParts3D, © The Database Center for Life Science, [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). [OrganUI skeleton-3d](https://github.com/organui/skeleton-3d)의 간소화본을 근육 모형에 맞게 크기·위치만 맞춰 씀
- 3D 근육 모형: [Gymmetry muscle model](https://github.com/kalibismail/gymmetry-muscle-model) (Z-Anatomy / BodyParts3D 기반), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- 종목 동작 그림: [Everkinetic](https://github.com/everkinetic/data) 선 그림, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (시작·끝 자세 위치를 맞추고 크기를 줄임) · [free-exercise-db](https://github.com/yuhonas/free-exercise-db) 사진, 퍼블릭 도메인 (크기를 줄임) · 그 밖의 종목은 머슬에서 직접 그린 픽토그램
- 자세 점검(시험판) 관절 찾기: [MediaPipe Pose Landmarker](https://github.com/google-ai-edge/mediapipe) (`lib/mediapipe`, @mediapipe/tasks-vision 1.4.0과 pose_landmarker_lite 모델), [Apache License 2.0](lib/mediapipe/LICENSE), 고지는 `lib/mediapipe/NOTICE`. 영상은 휴대폰 안에서만 처리
