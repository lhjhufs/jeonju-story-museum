# 「왕의 얼굴과 한 줌의 쌀」 장면 삽화 프롬프트 (Google Flow용)

- 작품: SVW-002 / 장면 S1~S6 (+ 선택: 표지 N-0)
- 근거: Supabase `scenes.illustration_brief` (장면별 삽화 설명)
- 원칙: 창작 삽화(CR). 풍경·뒷모습 위주로 그려 고증 위험을 줄인다. 얼굴 클로즈업, 의장(儀仗) 세부, 글자는 넣지 않는다.

---

## 1. 생성 순서

1. **S1을 먼저 4장 정도 생성**해서 화풍이 가장 마음에 드는 1장을 고른다.
2. 고른 S1 이미지를 **참조 이미지(재료)로 넣고**, 아래 공통 화풍 + 장면 프롬프트로 S2~S6을 생성한다.
   참조를 넣을 때 프롬프트 맨 앞에 `Match the exact painting style, palette and brushwork of the reference image.` 를 붙인다.
3. 비율은 **16:9 가로**.
4. 저장 이름: `S1.png` ~ `S6.png` (표지를 만들면 `N-0.png`)
5. 저장 위치: `platform/web/public/scenes/`

---

## 2. 공통 화풍 (모든 프롬프트 뒤에 붙임)

```
Style: traditional Korean ink-wash painting with light color (sumuk-damchae), Joseon dynasty genre painting mood, soft black ink brushstrokes on warm off-white hanji paper texture, muted earth tones of ochre, olive and grey-green, a single small accent of deep vermilion red, generous empty space, quiet and restrained atmosphere, figures small in the landscape and seen from behind or in silhouette, no visible faces in detail. Wide 16:9 composition.
```

> 한국어 요지: 조선 풍속화 분위기의 수묵 담채, 한지 질감, 흙빛·회녹색 위주에 인주색 포인트 하나, 여백 많이, 인물은 작고 뒷모습·실루엣.

## 3. 공통 제외 요소 (네거티브 칸이 있으면 넣고, 없으면 프롬프트 끝에 `Avoid:` 로 붙임)

```
Avoid: any text, letters, calligraphy, Chinese characters, signatures, red seal stamps with characters, watermarks, modern objects, Japanese kimono, samurai, Chinese hanfu, pagodas, Chinese-style roof curves, photorealism, anime style, 3D render, bright saturated colors, close-up faces, crowds of soldiers, flags, royal palanquin details.
```

> 한국어 요지: 글자·낙관·서명 금지(가짜 글씨 방지), 현대 물건, 일본·중국풍 복식과 건물, 사진풍·애니풍, 얼굴 클로즈업, 행렬 의장 세부 금지.

---

## 4. 장면별 프롬프트

### S1 · 물 대는 새벽
원래 설명: 새벽 안개 낀 논둑, 물꼬 앞에 쪼그린 여인과 소년의 뒷모습.

```
Early dawn in late spring, misty rice paddies near Jeonju, Korea, 1617. On a narrow earthen ridge between flooded paddies, a peasant woman in a plain white jeogori jacket and long faded indigo skirt, hair tied up under a white cloth, crouches beside a small water inlet, seen from behind. A boy of about fifteen with a single long braid down his back stands beside her holding a wooden spade. Thin silver water trickles into the paddy. Low mountains fade into pale mist in the distance. Quiet, hopeful, cool light.
```

### S2 · 누가 길로 갈 것인가
원래 설명: 어두운 방, 기침하는 남편의 실루엣, 마주 앉은 모자 / 흙짐을 진 사람들의 길.
→ 한 장에 두 장면은 어색하므로 **길 장면**을 기본안으로 한다. (방 장면은 아래 대안)

```
Daytime, a dusty country road outside a Korean village in 1617. Villagers in plain white and undyed hemp clothes carry earth on A-frame wooden carriers (jige) on their backs and pour it into a roadside ditch to level the road. Among them, a woman carries a basket of soil on her head, seen from behind. Thatched-roof farmhouses and green paddies in the background. Hazy late-spring light, a sense of tiring obligatory labor.
```

대안(방 장면):
```
Night inside a small thatched Korean farmhouse room, 1617. A dim oil lamp. In the background a man lies under a thin quilt, only his silhouette visible. In the foreground a mother and her teenage son sit facing each other on the floor, seen in profile silhouette. Paper-covered lattice door, earthen walls. Warm faint light, heavy silence.
```

### S3 · 밤의 물꼬
원래 설명: 달빛 아래 길가 도랑, 삽을 든 여인. 흙 사이로 스며드는 물줄기.

```
Late night under a bright moon, a freshly leveled country road beside dry, cracked rice paddies, Korea 1617. A lone peasant woman in a white jeogori and dark skirt, seen from behind, digs a small opening in the filled roadside ditch with a wooden spade. A thin line of moonlit water slips through the soil toward the parched field. Deep blue-grey ink night, silver moonlight, tension and secrecy.
```

### S4 · 들킨 밤
원래 설명: 횃불을 든 아전과 삽을 쥔 여인의 대치. 얼굴은 반쯤 그늘.

```
Night on a country road beside rice paddies, Korea 1617. A low-ranking local clerk in a plain grey-blue robe and a simple black horsehair hat holds up a burning torch. A few steps away a peasant woman grips a wooden spade, facing him. Both faces are half in shadow; the torchlight casts warm orange light on the ground and the small water channel between them. Mostly dark ink night, the torch flame as the only vermilion accent. Tense standoff, wide composition with both figures small.
```

### S5 · 미뤄지는 날
원래 설명: 우물가에 모인 여인들, 짙푸른 논.

```
Bright midsummer midday, a village well beside lush deep-green rice paddies, Korea 1617. Three or four peasant women in white jeogori and long skirts gather around a stone well with wooden buckets and a gourd dipper, chatting, seen from the side and back. Willow tree shade, cicada-summer heat haze, thatched roofs behind. Relaxed gossiping mood, vivid but muted green.
```

### S6 · 한 줌의 쌀
원래 설명: 찬바람 부는 길가, 보자기를 든 여인과 입김을 내뿜는 어린 군졸. 행렬의 의장 세부는 그리지 않음(고증 필요).

```
Early winter, a cold windswept country road between bare harvested rice fields, Korea 1617. A peasant woman in a padded white jeogori stands at the roadside holding out a small cloth bundle wrapped in a plain cloth. A young foot soldier in a dark plain uniform pauses to receive it, his breath visible in the cold air; both seen from the side at a distance. Far down the road, a long procession is only a faint, blurred line of figures disappearing into grey mist, with no flags or details. Pale winter sky, dry grasses bending in the wind, a single vermilion accent on the cloth bundle. Quiet, bittersweet farewell.
```

### (선택) N-0 · 표지
```
A wide empty landscape of rice paddies and a long straight country road leading toward distant misty mountains near Jeonju, Korea, at dawn. No people. Large empty sky for a title. Minimal, poetic.
```

---

## 5. 생성 후 확인할 것

- [ ] 글자·가짜 낙관이 들어가지 않았는가
- [ ] 일본·중국풍 복식이나 건물이 섞이지 않았는가
- [ ] 6장의 화풍이 통일되어 있는가
- [ ] 인물 얼굴이 지나치게 크게 그려지지 않았는가
- [ ] S6에 깃발·가마 등 의장 세부가 보이지 않는가

화면 표기(예정): `AI 생성 삽화(Google Flow) · 창작` — 사료 이미지가 아님을 밝힌다.

---

본 문서는 작성자의 검토 의견을 토대로 생성형 AI(Claude, Anthropic, 2026)의 도움을 받아 작성되었으며, 내용에 대한 최종 책임은 작성자에게 있습니다.
