/**
 * 분석을 화면과 별도의 작업자(worker)에서 돌립니다.
 *
 * 큰 파일은 JSON 해석만으로도 몇 초가 걸립니다. 그걸 화면과 같은 자리에서 하면
 * 그동안 화면이 통째로 멈춰(스크롤도 버튼도 안 먹음) 고장 난 것처럼 보입니다.
 * 여기서 돌리면 화면은 계속 부드럽게 움직입니다.
 */
import { analyzeConversationsFiles, type AnalysisOutcome } from "./analyze-core";

self.onmessage = async (event: MessageEvent<File[]>) => {
  const outcome: AnalysisOutcome = await analyzeConversationsFiles(event.data);
  self.postMessage(outcome);
};
