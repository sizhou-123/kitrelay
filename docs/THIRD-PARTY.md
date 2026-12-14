# Dependency record

The upstream browser runtime is copied from [Cognizant Agentic Web](https://github.com/cognizant-ai-labs/agentic-web/tree/bbd9712293abd9cb47142a9da3a5a60f4d977c56/skills/agentify-website/runtime), commit `bbd9712293abd9cb47142a9da3a5a60f4d977c56`. See the [runtime notice](../public/runtime/README.md), [Apache 2.0 text](../public/runtime/LICENSE.txt) and [upstream license](../public/runtime/UPSTREAM-LICENSE). The KitRelay adapter lives outside the vendor code. The extra upstream license file is included for reference.

The [opening snapshot](https://github.com/cognizant-ai-labs/agentic-web/blob/e4a8727d5c6807233b8976f28494bbdac7bc1c6e/docs/worldwide_agentic_web_mvp_spec.md) identifies itself as profile 0.2. The [pinned runtime snapshot](https://github.com/cognizant-ai-labs/agentic-web/blob/bbd9712293abd9cb47142a9da3a5a60f4d977c56/docs/worldwide_agentic_web_mvp_spec.md) contains profile 0.3. Comparing these two versions of this document found five changed lines, covering version/date, two reference links, a spacing correction and a duplicated heading. This comparison only covers that file. The official action bridge is a reference implementation extension.

## Local components

| Component | Version | Notice |
|---|---|---|
| React / React DOM / Scheduler | 19.2.4 / 19.2.4 / 0.27.0 | [React](third-party/react.txt), [React DOM](third-party/react-dom.txt), [Scheduler](third-party/scheduler.txt) |
| Lucide React | 0.577.0 | [ISC and Feather notice](third-party/lucide-react.txt) |
| esbuild, TypeScript, Playwright Core | 0.27.4, 5.9.3, 1.60.0 | Development tools, MIT / Apache 2.0 / Apache 2.0. See package-lock.json for exact dependencies. |
| [Qwen3 0.6B GGUF](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/tree/23749fefcc72300e3a2ad315e1317431b06b590a) | Q8_0 | Apache 2.0, separate model download |
| [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13171) | b13171, Windows CPU x64 | [Upstream license](https://github.com/ggml-org/llama.cpp/blob/b13171/LICENSE), separate download |

The product illustration is an original inline SVG. The demo is a local browser capture encoded by the installed FFmpeg. No music, external photographs, cloned voices or generated narrator are included. The browser, model, FFmpeg, llama.cpp and transient session data are not part of the source package. Review upstream bundled third-party notices and decide the project's own license before any public release.