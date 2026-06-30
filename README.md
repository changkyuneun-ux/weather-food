# 날씨와 음식

날씨에 어울리는 음식과 레시피를 추천하는 로컬용 웹 앱.

## 주의
**로컬·개인용 전용입니다.** API 키가 브라우저 번들에 포함되므로 공개 배포하지 마세요.

## 실행
1. `.env.local.example`를 복사해 `.env.local`을 만들고 키를 채웁니다.
   - `VITE_OPENWEATHER_KEY`: https://openweathermap.org 에서 발급
   - `VITE_ANTHROPIC_KEY`: https://console.anthropic.com 에서 발급
2. 의존성 설치 및 실행:
   ```bash
   npm install
   npm run dev
   ```
3. 표시되는 로컬 주소를 브라우저에서 엽니다.
