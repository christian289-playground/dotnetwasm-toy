# GitHub CLI 계정

이 저장소에서는 GitHub CLI를 항상 `christian289` 계정으로 사용한다.

- `gh` 명령이나 원격 git 작업(`push`, `fetch`, `pull`) 전에 활성 계정을 확인하고, 다르면 전환한다.

  ```sh
  gh api user --jq .login          # christian289 여야 한다
  gh auth switch -u christian289
  ```

- `GH_TOKEN`/`GITHUB_TOKEN` 환경 변수가 있으면 전환한 계정보다 우선하므로, 설정되어 있으면 해제한다.
- 원격 저장소: `christian289-playground/dotnetwasm-toy`
- 커밋은 `feat: 모래 도구 추가`처럼 관례형 접두사와 한글 설명으로 나눈다. 푸시는 요청된 배포 범위에서만, 로컬 검증을 마친 뒤 한 번으로 모은다. 강제 푸시하지 않는다.

# .NET WebAssembly 실험실

- Blazor 없이 `Microsoft.NET.Sdk.WebAssembly`를 쓴다. 계산은 C#, 입출력은 JS로 분리한다. 캔버스는 프레임당 한 번 RGBA 버퍼를 넘긴다. 픽셀마다 JS를 호출하지 않는다.
- GitHub Pages는 정적 호스팅이다. COOP/COEP 헤더나 공유 메모리에 의존하지 않는다. .NET은 단일 스레드로 실행한다. 별도 Worker는 메시지만 주고받는다.
- `dotnetwasm-toy`는 목록만 제공한다. `dotnetwasm-{sand,ray,chip8,inspector,playground}`는 각각 독립 저장소와 Pages 사이트다. 사이트 간 이동은 공개 주소로, 사이트 내부 모듈·워커·리소스는 상대 경로로 참조한다. 사용자 파일과 코드는 브라우저에서만 처리한다.
- 각 저장소에서 `npm ci`, `npm run build`, `npm test`로 해당 저장소의 하위 경로를 확인한다. GitHub Actions에서 검증된 정적 파일만 Pages에 직접 배포한다. 앱은 `publish/wwwroot`를 기준으로 `_framework`를 빠뜨리지 않는다. Jekyll을 거치지 않는다. 브랜치 게시로 바꿀 때는 게시 루트에 `.nojekyll`이 필요하다.
