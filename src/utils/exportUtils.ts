import type { WorkspaceState } from '../types/workspace';

export function generateMarkdownExport(state: WorkspaceState): string {
  const { workflow, selectedProject, aiMode } = state;
  const totalIn = workflow.steps.reduce(
    (sum, s) => sum + (s.tokensActualInput ?? s.tokensEstimatedInput),
    0
  );
  const totalOut = workflow.steps.reduce(
    (sum, s) => sum + (s.tokensActualOutput ?? s.tokensEstimatedOutput),
    0
  );

  const lines: string[] = [
    `# RepoSathi Workflow Summary (Mock / Sandbox Demo)`,
    ``,
    `> Generated: ${new Date().toISOString()}`,
    `> Status note: Prototype mock/sandbox data — no real external production records modified.`,
    ``,
    `## Workspace Context`,
    `- **Project:** ${selectedProject.name}`,
    `- **Repository:** \`${selectedProject.repo}\` (branch \`${selectedProject.branch}\`, SHA \`${selectedProject.commitSha}\`)`,
    `- **Issue Tracker:** ${selectedProject.issueTrackerProject}`,
    `- **Workflow ID:** \`${workflow.id}\``,
    `- **AI Mode:** \`${aiMode}\``,
    `- **Estimated/Mock Tokens Recorded:** ${totalIn.toLocaleString()} input / ${totalOut.toLocaleString()} output`,
    ``,
    `## Original Goal Prompt`,
    `> ${workflow.originalGoal}`,
    ``,
    `## Step Results & Accepted Revisions`,
  ];

  for (const step of workflow.steps) {
    lines.push(
      ``,
      `### ${step.order}. ${step.title} (\`${step.status.toUpperCase()}\`)`,
      `- **App / Operation:** \`${step.app}\` · \`${step.typedOperation}\``,
      `- **Target Record:** \`${step.targetRecordId}\``,
      `- **Source Version:** \`${step.sourceVersion ?? 'n/a'}\``,
      `- **Current Revision:** v${step.currentRevision} (Attempt #${step.attempt})`,
      `- **Risk Classification:** \`${step.risk}\``,
      `- **Dependencies:** ${step.dependencyIds.length ? step.dependencyIds.join(', ') : 'none'}`
    );

    if (step.receipt) {
      lines.push(
        `- **External Receipt:** \`${step.receipt.actionId}\` · Object \`${step.receipt.objectId}\` · Readback verified: ${step.receipt.readbackVerified}`
      );
      lines.push(`- **Idempotency Key:** \`${step.receipt.idempotencyKey}\``);
    }

    if (step.evidence.length > 0) {
      lines.push(`- **Source Evidence:**`);
      for (const ev of step.evidence) {
        lines.push(`  - [${ev.label}](${ev.uri}) — version \`${ev.version}\` (${ev.timestamp})`);
      }
    }

    lines.push(``, `**Summary:** ${step.resultSummary}`, ``, '```text', step.resultDetail, '```');
  }

  lines.push(
    ``,
    `## Audit Log (Latest 15 Events)`,
    ...state.activityLog
      .slice(0, 15)
      .map(
        (e) =>
          `- \`${e.timestamp}\` [${e.severity.toUpperCase()}] **${e.title}** — ${e.detail}`
      )
  );

  return lines.join('\n');
}

export function generateJsonExport(state: WorkspaceState): string {
  const payload = {
    schema: 'reposathi.workflow.export.v1',
    exportedAt: new Date().toISOString(),
    isMockSandbox: true,
    project: state.selectedProject,
    aiMode: state.aiMode,
    workflow: {
      id: state.workflow.id,
      title: state.workflow.title,
      originalGoal: state.workflow.originalGoal,
      allowedApps: state.workflow.allowedApps,
      steps: state.workflow.steps.map((s) => ({
        id: s.id,
        order: s.order,
        title: s.title,
        app: s.app,
        typedOperation: s.typedOperation,
        targetRecordId: s.targetRecordId,
        sourceVersion: s.sourceVersion,
        dependencyIds: s.dependencyIds,
        risk: s.risk,
        status: s.status,
        attempt: s.attempt,
        currentRevision: s.currentRevision,
        providerMode: s.providerMode,
        idempotencyKey: s.idempotencyKey,
        receipt: s.receipt ?? null,
        evidence: s.evidence,
        resultSummary: s.resultSummary,
        resultDetail: s.resultDetail,
        revisionsCount: s.revisions.length,
        verificationTimestamp: s.verificationTimestamp ?? null,
      })),
    },
    recentAuditEvents: state.activityLog.slice(0, 25),
  };

  return JSON.stringify(payload, null, 2);
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
