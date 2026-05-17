import * as vscode from "vscode";
import { analyzeFeatureText, FeatureAnalyzeResponse } from "./api";

export class TestGenChatProvider implements vscode.WebviewViewProvider {
  public static readonly viewId = "testgen.chatView";
  private _view?: vscode.WebviewView;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  resolveWebviewView(webviewView: vscode.WebviewView) {
    this._view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this._getHtml();

    webviewView.webview.onDidReceiveMessage(async (message) => {
      if (message.type === "analyze") {
        await this._handleAnalyze(message.text);
      }
    });
  }

  public sendTextToChat(text: string) {
    if (this._view) {
      this._view.show(true);
      this._view.webview.postMessage({ type: "prefill", text });
    }
  }

  private async _handleAnalyze(rawText: string) {
    this._post({ type: "userMessage", text: rawText });
    this._post({ type: "loading" });

    try {
      const result = await analyzeFeatureText(rawText);
      this._post({ type: "result", data: result });
    } catch (err: any) {
      this._post({ type: "error", message: err.message });
    }
  }

  private _post(message: object) {
    this._view?.webview.postMessage(message);
  }

  private _getHtml(): string {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    color: var(--vscode-foreground);
    background: var(--vscode-sideBar-background);
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }
  #messages {
    flex: 1;
    overflow-y: auto;
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .msg-user {
    background: var(--vscode-input-background);
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 0.9em;
    color: var(--vscode-foreground);
    align-self: flex-end;
    max-width: 90%;
    word-break: break-word;
  }
  .msg-assistant {
    background: var(--vscode-editor-inactiveSelectionBackground);
    border-left: 3px solid var(--vscode-focusBorder);
    border-radius: 6px;
    padding: 10px 12px;
    font-size: 0.88em;
  }
  .msg-assistant h3 {
    font-size: 0.8em;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--vscode-descriptionForeground);
    margin-bottom: 6px;
    margin-top: 10px;
  }
  .msg-assistant h3:first-child { margin-top: 0; }
  .badge {
    display: inline-block;
    padding: 1px 8px;
    border-radius: 4px;
    font-weight: bold;
    font-size: 0.82em;
  }
  .Crítica { background: #c0392b; color: #fff; }
  .Alta    { background: #e67e22; color: #fff; }
  .Média   { background: #f1c40f; color: #000; }
  .Baixa   { background: #27ae60; color: #fff; }
  .tag {
    display: inline-block;
    background: var(--vscode-badge-background);
    color: var(--vscode-badge-foreground);
    padding: 1px 7px;
    border-radius: 4px;
    font-size: 0.82em;
    margin: 2px 2px 2px 0;
  }
  ul { padding-left: 16px; }
  li { margin: 3px 0; }
  .loading {
    color: var(--vscode-descriptionForeground);
    font-style: italic;
    font-size: 0.88em;
  }
  .error {
    color: var(--vscode-errorForeground);
    font-size: 0.88em;
  }
  .welcome {
    color: var(--vscode-descriptionForeground);
    font-size: 0.88em;
    text-align: center;
    margin-top: 20px;
    line-height: 1.6;
  }
  #input-area {
    display: flex;
    gap: 6px;
    padding: 10px;
    border-top: 1px solid var(--vscode-panel-border);
    background: var(--vscode-sideBar-background);
  }
  #input {
    flex: 1;
    resize: none;
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border, transparent);
    border-radius: 6px;
    padding: 8px;
    font-family: inherit;
    font-size: 0.9em;
    min-height: 60px;
    max-height: 120px;
  }
  #input:focus { outline: 1px solid var(--vscode-focusBorder); }
  #send {
    background: var(--vscode-button-background);
    color: var(--vscode-button-foreground);
    border: none;
    border-radius: 6px;
    padding: 0 12px;
    cursor: pointer;
    font-size: 1.1em;
    align-self: flex-end;
    height: 36px;
  }
  #send:hover { background: var(--vscode-button-hoverBackground); }
</style>
</head>
<body>
<div id="messages">
  <div class="welcome">
    Descreva uma feature em linguagem natural<br>e o TestGen vai identificar riscos,<br>criticidade e tipos de teste.
  </div>
</div>
<div id="input-area">
  <textarea id="input" placeholder="Ex: Tela de login com autenticação em dois fatores..."></textarea>
  <button id="send" title="Analisar (Enter)">&#9654;</button>
</div>

<script>
  const vscode = acquireVsCodeApi();
  const messagesEl = document.getElementById('messages');
  const inputEl = document.getElementById('input');
  const sendBtn = document.getElementById('send');

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'msg-user';
    div.textContent = text;
    messagesEl.appendChild(div);
    scrollBottom();
  }

  function addLoading() {
    const div = document.createElement('div');
    div.className = 'loading';
    div.id = 'loading-msg';
    div.textContent = 'Analisando feature...';
    messagesEl.appendChild(div);
    scrollBottom();
    return div;
  }

  function removeLoading() {
    document.getElementById('loading-msg')?.remove();
  }

  function addResult(data) {
    removeLoading();
    const risks = data.identified_risks.map(r => '<li>' + r + '</li>').join('');
    const tags = data.recommended_test_types.map(t => '<span class="tag">' + t + '</span>').join('');
    const scenarios = data.prioritized_scenarios.map(s => '<li>' + s + '</li>').join('');

    const div = document.createElement('div');
    div.className = 'msg-assistant';
    div.innerHTML =
      '<h3>Feature</h3><strong>' + data.feature_name + '</strong> ' +
      '<span class="badge ' + data.criticality + '">' + (data.criticality || '—') + '</span>' +
      (risks ? '<h3>Riscos identificados</h3><ul>' + risks + '</ul>' : '') +
      (tags ? '<h3>Tipos de teste</h3><p>' + tags + '</p>' : '') +
      (scenarios ? '<h3>Cenários prioritários</h3><ul>' + scenarios + '</ul>' : '') +
      (data.justification ? '<h3>Justificativa</h3><p>' + data.justification + '</p>' : '');
    messagesEl.appendChild(div);
    scrollBottom();
  }

  function addError(msg) {
    removeLoading();
    const div = document.createElement('div');
    div.className = 'error';
    div.textContent = 'Erro: ' + msg;
    messagesEl.appendChild(div);
    scrollBottom();
  }

  function send() {
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = '';
    vscode.postMessage({ type: 'analyze', text });
  }

  sendBtn.addEventListener('click', send);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (msg.type === 'userMessage') addUserMessage(msg.text);
    else if (msg.type === 'loading')  addLoading();
    else if (msg.type === 'result')   addResult(msg.data);
    else if (msg.type === 'error')    addError(msg.message);
    else if (msg.type === 'prefill')  { inputEl.value = msg.text; inputEl.focus(); }
  });
</script>
</body>
</html>`;
  }
}
