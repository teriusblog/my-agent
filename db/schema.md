# 임시 DB 구조
CSV 파일 1개가 구글 스프레드시트의 탭 1개가 된다. 파일 이름이 탭 이름, 첫 줄이 열 이름이다.

| 탭 | 한 행의 뜻 | 고유 번호 | 연결 | 공개 범위 |
| --- | --- | --- | --- | --- |
| places | 장소 1곳 | place_id | 없음 | 모두 |
| records | 신청·방문 기록 1건 | record_id | place_id → places | 해당 가족만 |
| reviews | 후기 1건 | review_id | record_id → records, place_id → places | is_public이 TRUE인 것만 |
| sources | 출처 1개 | source_id | 없음 | 관리자 |
| source_logs | 출처 확인 1번 | log_id | source_id → sources | 관리자 |

## 규칙
- 고유 번호와 열 이름은 바꾸지 않는다.
- 날짜는 2026-12-24 형식으로 적는다.
- records의 status는 reservation(신청완료) 또는 visit(다녀옴)만 쓴다.
- tags처럼 값이 여러 개면 | 로 나눈다.
- 이름, 연락처, 아이 정보는 저장하지 않는다. 가족은 family_id로만 구분한다.
- places, records, reviews는 build-db.js가 다시 만든다. 직접 고치지 않는다.
- sources, source_logs는 직접 관리한다. sources.md를 고치면 함께 고친다.