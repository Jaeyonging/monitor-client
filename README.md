# Server Monitor — Client

서버 리소스 및 서비스 상태를 실시간으로 모니터링하는 대시보드 프론트엔드입니다.  
백엔드(Express)와 함께 동작하며, SSE(Server-Sent Events) 기반 실시간 업데이트를 지원합니다.

**프로덕션 URL**: https://monitor.jaeyonging.com

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 18 + TypeScript + Vite |
| 상태관리 | Zustand (localStorage 영속) |
| 스타일 | Tailwind CSS (slate 다크 테마) |
| 차트 | Recharts |
| 터미널 | xterm.js v5 |
| 라우팅 | React Router v6 |
| HTTP | Axios |
| 실시간 | SSE (Server-Sent Events) |

## 주요 기능

- **대시보드** — CPU / 메모리 / 디스크 / 네트워크 실시간 차트 (SSE 2s)
- **프로세스** — CPU 상위 프로세스 목록 실시간 (SSE 3s)
- **헬스체크** — HTTP 엔드포인트 상태 모니터링 (SSE 5s)
- **시스템 정보** — 서버 OS / CPU / 메모리 레이아웃 / 디스크 / 네트워크
- **DB 모니터링** — MySQL 상태 / 테이블 / 스키마 / 쿼리 실행
- **보안** — 열린 포트 / 활성 연결 / 로그인 실패 기록
- **SSL 인증서** — 도메인별 만료일 확인 및 경고
- **크론 작업** — 시스템 크론 작업 목록
- **로그 뷰어** — `/var/log` 파일 실시간 조회
- **파일 탐색기** — 서버 파일 시스템 탐색 / 생성 / 삭제 (OTP 인증)
- **터미널** — WebSocket 기반 브라우저 터미널
- **방문 통계** — Apache 로그 분석 (페이지뷰 / IP / User Agent)
- **알람** — CPU / 메모리 / 디스크 임계값 알림 (이메일)
- **설정** — 알림 이메일 / 보존 기간 설정
- **게스트 모드** — 제한된 읽기 전용 접근

## 시작하기

### 요구사항

- Node.js 18+
- 백엔드 서버(`../app.js`)가 `localhost:5020`에서 실행 중이어야 합니다.

### 설치 및 개발 서버

```bash
npm install
npm run dev
# http://localhost:5173 에서 실행
# /api 요청은 localhost:5020으로 프록시됩니다.
```

### 프로덕션 빌드

```bash
npm run build
# 빌드 결과물은 ../dist/ 에 생성됩니다.
# Express 서버가 dist/ 를 정적 파일로 서빙합니다.
```

## 프로젝트 구조

```
src/
├── api/          # Axios 인스턴스 및 API 함수
├── component/    # 공통 컴포넌트 (Layout, GuestBlock 등)
├── hooks/        # useSSE, usePolling
├── pages/        # 각 페이지 컴포넌트
├── routes/       # React Router 설정 및 인증 가드
├── store/        # Zustand 스토어 (인증)
└── types/        # TypeScript 타입 정의
```

## 인증

- 이메일 OTP 인증 방식 (허용된 이메일만 접근 가능)
- JWT 토큰 (24시간 유효), localStorage 저장
- 게스트 모드 지원 (일부 기능 제한)

## 환경 설정

백엔드 서버의 `.env` 파일에서 설정합니다. 프론트엔드에는 별도의 환경변수가 없습니다.

개발 시 API 프록시 타겟은 `vite.config.ts`에서 변경할 수 있습니다.

```ts
// vite.config.ts
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:5020', // 백엔드 주소
    },
  },
},
```
