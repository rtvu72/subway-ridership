# 자료 만드는 도구

사이트의 `js/` 안 자료 파일(data.js, names.js, neighbors.js, transfers.js, shared.js)을 만들 때 쓴 파이썬 스크립트입니다.
모두 경로를 인자로 받으니 어느 폴더에서든 `python -I 스크립트.py 인자…`로 실행합니다.

## 주의

- `add.py`, `busan.py`는 `js/` 파일 **끝에 자료를 덧붙입니다.** 같은 자료로 두 번 돌리면 중복되니, 돌리기 전에 `js/`를 복사해 두세요.
- 원자료(내려받은 csv·xlsx)는 용량이 커서 이 폴더에 두지 않았습니다. 출처는 `js/data.js` 맨 위 주석에 적혀 있습니다.
- 원자료는 믿을 수 없는 파일일 수 있으니 새 빈 폴더에 받고, 읽을 때는 `python -I`를 쓰세요.

## 스크립트

| 파일 | 하는 일 | 인자 |
|---|---|---|
| `xl.py` | xlsx의 모든 시트를 csv로 풀기(한국철도공사 파일) | `원본.xlsx 출력폴더` |
| `xlsx2csv.py` | xlsx 한 시트를 csv로 풀기(역 표준 자료) | `원본.xlsx 출력.csv` |
| `add.py` | 서울시 파일에 없는 수도권 역(서해선, 인천 7호선, 구리 8호선)을 data.js·names.js에 덧붙임 | `인천.csv 코레일.csv 구리폴더 std.csv data.js names.js` |
| `busan.py` | 부산 1~4호선(부산교통공사 시간대별)과 동해선(코레일)을 data.js·names.js·neighbors.js·transfers.js·shared.js에 덧붙임 | `시간대별.csv 코레일.csv std.csv 프로젝트폴더` |
| `hourly.py` | 서울교통공사·부산교통공사 시간대별 일별 자료를 역마다 평일·휴일 20칸 평균으로 줄여 js/hourly.js를 새로 만듦(덧붙이지 않고 덮어씀) | `서울.csv 부산.csv 인천.csv 프로젝트폴더` |
| `incheon.py` | 인천교통공사 1·2호선(2025)을 data.js·names.js·neighbors.js·transfers.js에 덧붙임(두 번 돌리면 중복) | `인천.csv std.csv 프로젝트폴더` |
| `kric.py` | 철도통계(KRiC) ‘역별 승강차실적(월)’ 2025년 조회 화면 HTML에서 신분당선·용인 에버라인·의정부경전철을 data.js·names.js·neighbors.js·transfers.js에 덧붙임(두 번 돌리면 중복, 화면 주소는 파일 첫 줄에 있음) | `HTML폴더 std.csv 프로젝트폴더` |
| `kric2.py` | 같은 철도통계 HTML에서 김포골드라인·부산김해경전철·진접선·8호선 별내선을 덧붙인다. 원자료 오류로 믿을 수 없는 달(김포골드라인 11월·장기역 3월, 별내선 11월)은 빼고 data.js 끝의 `EXCLUDED_MONTHS`에 적는다. 사용법은 파일 맨 위에 있다. | `python -I tools/kric2.py 저장한HTML폴더 std.csv 프로젝트폴더` |
| `en.py` | 역 영어 이름표(names.js) 만들기 | `std.csv data.js 출력.js` |
| `nb.py` | 앞·뒤 역(neighbors.js) 계산 | `std.csv data.js neighbors.js 출력.json` |
| `tr.py` | 같은 이름 역의 갈아타기(transfers.js) 계산 | `std.csv data.js 출력.json` |
| `rail.py` | 갈아타기에 KTX·ITX 표시를 덧붙임 | `data.js shared.js transfers.js` |
| `miss.py` | std.csv에 있는데 data.js에 없는 역 찾기 | `std.csv data.js en.py` |
| `make_images.py` | 탭 아이콘과 공유 미리보기 그림(`img/`)을 다시 만들기. 윈도우의 Noto Sans KR 글꼴과 pillow가 필요 | `프로젝트폴더` |
| `make_icons.py` | 홈 화면에 설치하는 앱용 아이콘(`img/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) 만들기. pillow만 필요 | `프로젝트폴더` |

## 자료

- `std.csv`: 철도 데이터 포털(KRIC)에서 받은 도시철도 역사 표준 자료(xlsx)를 `xlsx2csv.py`로 푼 것. 역번호·노선·영어 이름·좌표가 들어 있고, 영어 이름과 앞·뒤 역 계산에 씁니다. 받은 자료 이름은 철도 데이터 포털 ‘전체_도시철도역사정보’(2026년 6월 30일 파일)입니다.
