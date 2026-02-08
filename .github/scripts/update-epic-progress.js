// update-epic-progress.js
// Script to update Epic issue progress for GitHub Actions workflow
// Extracted from previous YAML-embedded logic

import { Octokit } from "@octokit/rest";

async function run() {
  try {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("GITHUB_TOKEN not set");
    const octokit = new Octokit({ auth: token });
    const repo = process.env.GITHUB_REPOSITORY;
    if (!repo) throw new Error("GITHUB_REPOSITORY not set");
    const [owner, repoName] = repo.split("/");
    const epicNumber = process.env.EPIC_ISSUE_NUMBER;
    if (!epicNumber) throw new Error("EPIC_ISSUE_NUMBER not set");

    // Fetch the epic issue
    const { data: epic } = await octokit.issues.get({
      owner,
      repo: repoName,
      issue_number: epicNumber,
    });

    // Find all sub-issues referenced in the epic body (e.g., #123)
    const subIssueNumbers = Array.from(
      epic.body.matchAll(/#(\d+)/g),
      (m) => parseInt(m[1], 10)
    ).filter((n) => n !== parseInt(epicNumber, 10));

    // Fetch sub-issue states
    const subIssues = await Promise.all(
      subIssueNumbers.map(async (number) => {
        const { data } = await octokit.issues.get({ owner, repo: repoName, issue_number: number });
        return { number, title: data.title, state: data.state };
      })
    );

    const total = subIssues.length;
    const completed = subIssues.filter((i) => i.state === "closed").length;
    const inProgress = subIssues.filter((i) => i.state === "open").length;
    const notStarted = 0; // Optionally, add logic for "not started" if needed
    const percentage = total ? Math.round((completed / total) * 100) : 0;

    const progressSection = `## Progress Tracking\n- **Total Sub-Issues**: ${total}\n- **Completed**: ${completed} (${percentage}%)\n- **In Progress**: ${inProgress}\n- **Not Started**: ${notStarted}\n\n${subIssues
      .map(
        (i) => `- ${i.state === "closed" ? "✅" : "⏳"} #${i.number} - ${i.title}`
      )
      .join("\n")}`;

    // Update epic issue body
    const progressRegex = /## Progress Tracking[\s\S]*?(?=##|$)/;
    let newBody = epic.body || "";
    if (progressRegex.test(newBody)) {
      newBody = newBody.replace(progressRegex, progressSection + "\n\n");
    } else {
      newBody = newBody + "\n\n" + progressSection;
    }

    await octokit.issues.update({
      owner,
      repo: repoName,
      issue_number: epicNumber,
      body: newBody,
    });

    console.log("Epic progress updated successfully");
  } catch (error) {
    console.error("Error updating epic progress:", error);
    process.exit(1);
  }
}

run();
