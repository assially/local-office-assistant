# Local Office Assistant

A self-hosted, Chinese-language office assistant built on Libre WebUI and Ollama. It gives a regular chat model a reusable office role and a dedicated conversation for meeting minutes, action items, weekly updates, and workplace messages.

![Local Office Assistant running in Libre WebUI with a synthetic prompt](docs/images/office-chat.png)

*Actual interface from a disposable demo account with synthetic content. The screenshot uses the lightweight Qwen model. The default setup uses DeepSeek R1 7B.*

## Product scope

| Workflow | Expected behavior |
| --- | --- |
| Meeting notes | Present decisions and action items with an owner and due date. Use `待确认` for fields missing from the source. |
| Weekly updates | Turn supplied bullets into a concise Chinese draft. |
| Workplace messages | Draft or revise copy users can review and send themselves. |
| Document-grounded Q&A | An extension point using Libre WebUI's document capabilities. The starter contains no company corpus. |

This starter provides the office persona, launcher, setup script, and a direct conversation. The interface, authentication, message storage, inference routing, and document features come from [Libre WebUI](https://github.com/libre-webui/libre-webui).

## Architecture

![Browser, Libre WebUI, Ollama, and local SQLite architecture](docs/images/local-architecture.png)

The browser talks to the loopback Libre WebUI server. The server loads the selected persona and session, resolves generation options, and sends the request to Ollama. Ollama runs the model locally. Libre WebUI persists the profile and conversation in SQLite under the configured data directory.

## Quick start

Requirements are Node.js **22.22.0 or newer**, npm, and a running [Ollama](https://ollama.com/) service. The setup targets Libre WebUI **0.46.2** and its local SQLite deployment.

```bash
npm ci
ollama pull deepseek-r1:7b
npm start
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787/) and create the first local account. In another terminal, initialize its office persona and conversation.

```bash
npm run setup -- your-local-username
```

Open the conversation URL printed by setup. Running setup again for the same account and model reuses the existing persona and conversation. It preserves an existing smaller context limit and other pinned model settings. Start and setup must use the same environment if you override the defaults.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `OFFICE_PORT` | `8787` | Libre WebUI port on `127.0.0.1` |
| `OFFICE_DATA_DIR` | `.local-data` | SQLite data and application state |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Base URL of your Ollama service |
| `OFFICE_MODEL` | `deepseek-r1:7b` | Model selected during initial setup |

For a quick local smoke test, run `ollama pull qwen2.5:0.5b`, then set `OFFICE_MODEL=qwen2.5:0.5b` before the first setup. In PowerShell, use `$env:OFFICE_MODEL='qwen2.5:0.5b'`. The smaller model responds faster in the tested environment and can misassign owners or dates in meeting notes. An existing persona can change models in the dashboard.

## Role configuration

![Office persona in the Libre WebUI persona library](docs/images/persona-library.png)

The reusable prompt lives in [assistant/persona.json](assistant/persona.json). It defines the assistant's Chinese name, supported writing tasks, and rules for unknown fields. Edit the preset before the first setup to change the initial role. For an existing role, edit it from the Personas page. The setup script uses the installed Libre WebUI services and is pinned to the tested release.

Try a synthetic meeting note:

> 整理会议纪要：周五上线。小李周四下班前完成回归测试。培训材料需要更新，负责人和截止日期待确认。

Check that the response retains Friday as the launch decision, associates Li with Thursday's regression testing deadline, and marks the training material owner and deadline as unconfirmed. Review facts and deadlines before distributing the result.

## Verification and troubleshooting

| Observation | What was verified |
| --- | --- |
| Original desktop failure | The chat backend reported that DeepSeek needed 11.3 GiB with a 32,768-token context. Available memory was about 9.5–9.7 GiB. |
| Configuration change | The model's context was pinned to 4,096 tokens, then the production persona generated a complete Chinese introduction through the same streaming backend used by the chat UI. |
| Latency | One verified 7B streaming introduction took about 160 seconds on the development machine. Response time varies with hardware, context, and model. |
| Deployment | The server binds to loopback and prints the account-specific conversation URL. Check the Ollama port if the app opens but inference fails. |

A 4,096-token context constrains long inputs. For long transcripts, split the source into sections and review each section before merging the result.

```bash
npm run check
```

## Repository layout

```text
assistant/persona.json   Reusable role and generation parameters
scripts/                 Local launcher and account setup
docs/images/             Architecture and actual demo screenshots
```

## License and attribution

Apache-2.0. This project depends on Libre WebUI rather than copying its source into this repository. See the [upstream project and license](https://github.com/libre-webui/libre-webui) and this repository's [LICENSE](LICENSE) and [NOTICE](NOTICE).
