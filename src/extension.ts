import * as vscode from "vscode";
import { analyzeFeatureText, analyzeFeatureJson } from "./api";
import { showResultPanel } from "./panel";

export function activate(context: vscode.ExtensionContext) {
  // Command 1: analyze selected text (or prompt for input)
  const analyzeText = vscode.commands.registerCommand(
    "testgen.analyzeText",
    async () => {
      const editor = vscode.window.activeTextEditor;
      let rawText = editor?.document.getText(editor.selection).trim();

      if (!rawText) {
        rawText = await vscode.window.showInputBox({
          prompt: "Descreva a feature em texto livre",
          placeHolder:
            "Ex: Tela de cadastro onde o usuário informa nome, e-mail e senha...",
        });
      }

      if (!rawText) {
        return;
      }

      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "TestGen: analisando feature...",
          cancellable: false,
        },
        async () => {
          try {
            const result = await analyzeFeatureText(rawText!);
            showResultPanel(result, context);
          } catch (err: any) {
            vscode.window.showErrorMessage(
              `TestGen: erro ao chamar a API — ${err.message}`
            );
          }
        }
      );
    }
  );

  // Command 2: analyze via JSON input (paste structured payload)
  const analyzeJson = vscode.commands.registerCommand(
    "testgen.analyzeJson",
    async () => {
      const input = await vscode.window.showInputBox({
        prompt: 'Cole o JSON da feature (campos: feature_name, description, business_rules, dependencies)',
        placeHolder: '{"feature_name": "...", "description": "...", "business_rules": [], "dependencies": []}',
      });

      if (!input) {
        return;
      }

      let payload: any;
      try {
        payload = JSON.parse(input);
      } catch {
        vscode.window.showErrorMessage("TestGen: JSON inválido.");
        return;
      }

      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "TestGen: analisando feature...",
          cancellable: false,
        },
        async () => {
          try {
            const result = await analyzeFeatureJson(payload);
            showResultPanel(result, context);
          } catch (err: any) {
            vscode.window.showErrorMessage(
              `TestGen: erro ao chamar a API — ${err.message}`
            );
          }
        }
      );
    }
  );

  context.subscriptions.push(analyzeText, analyzeJson);
}

export function deactivate() {}
