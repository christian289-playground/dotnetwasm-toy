# GitHub CLI 계정

이 저장소에서는 GitHub CLI를 항상 `christian289` 계정으로 사용한다.

- `gh` 명령이나 원격 git 작업(`push`, `fetch`, `pull`) 전에 활성 계정을 확인하고, 다르면 전환한다.

  ```sh
  gh api user --jq .login          # christian289 여야 한다
  gh auth switch -u christian289
  ```

- `GH_TOKEN`/`GITHUB_TOKEN` 환경 변수가 있으면 전환한 계정보다 우선하므로, 설정되어 있으면 해제한다.
- 원격 저장소: `christian289-playground/dotnetwasm-toy`
