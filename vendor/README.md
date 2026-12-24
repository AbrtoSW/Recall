# Sign in with ChatGPT

`siwc-local-0.1.0.tgz` is the unmodified local package built from OpenAI’s [Sign in with ChatGPT DevKit](https://github.com/openai/sign-in-with-chatgpt-devkit/tree/0a36fefeb913055c8c7a1a29b63d82b96b2e841a). The package is private on npm. Its noncommercial license, third-party notices and dependency inventory are included in the archive. Use this copy for personal, noncommercial development only.

To reproduce the archive from that revision, run these commands at the DevKit repository root with Node 24.

```sh
npm ci --ignore-scripts --no-audit --no-fund --workspace @siwc/local --include-workspace-root
npm run build -w @siwc/local
npm pack -w @siwc/local
```
