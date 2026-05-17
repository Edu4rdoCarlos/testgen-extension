import axios from "axios";
import * as vscode from "vscode";

export interface FeatureAnalyzeRequest {
  feature_name: string;
  description: string;
  business_rules: string[];
  dependencies: string[];
}

export interface FeatureAnalyzeResponse {
  feature_name: string;
  criticality: string | null;
  identified_risks: string[];
  recommended_test_types: string[];
  prioritized_scenarios: string[];
  justification: string | null;
  final_documentation: string | null;
  reflection_logs: string[];
  reflection_iteration: number;
}

function getApiUrl(): string {
  return vscode.workspace
    .getConfiguration("testgen")
    .get<string>("apiUrl", "http://localhost:8000");
}

export async function analyzeFeatureText(
  rawText: string
): Promise<FeatureAnalyzeResponse> {
  const url = `${getApiUrl()}/api/v1/feature/analyze/text`;
  const response = await axios.post<FeatureAnalyzeResponse>(url, {
    raw_text: rawText,
  });
  return response.data;
}

export async function analyzeFeatureJson(
  payload: FeatureAnalyzeRequest
): Promise<FeatureAnalyzeResponse> {
  const url = `${getApiUrl()}/api/v1/feature/analyze`;
  const response = await axios.post<FeatureAnalyzeResponse>(url, payload);
  return response.data;
}
